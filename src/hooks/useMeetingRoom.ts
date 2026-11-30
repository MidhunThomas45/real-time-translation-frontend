import { useCallback, useEffect, useRef, useState } from 'react';
import { arrayBufferToBase64, float32ToPcm16Buffer } from '@/lib/audio';
import { interpreterAudioQueue } from '@/lib/audioQueue';
import { buildWsUrl } from '@/lib/config';
import type { JapaneseRegister } from '@/types/api';
import type {
  MeetingJoinConfig,
  MeetingUtteranceItem,
  PartialCaptionEvent,
  ParticipantPresence,
} from '@/types/meeting';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface UseMeetingRoomOptions {
  roomCode: string;
  joined: boolean;
  config: MeetingJoinConfig;
  onMeetingEnded?: () => void;
}

export function useMeetingRoom({
  roomCode,
  joined,
  config,
  onMeetingEnded,
}: UseMeetingRoomOptions) {
  const [connected, setConnected] = useState(false);
  const [myId] = useState(() => `p_${Math.random().toString(36).slice(2, 10)}`);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [roomTitle, setRoomTitle] = useState('AI Multilingual Meeting');

  const [participants, setParticipants] = useState<ParticipantPresence[]>([]);
  const [utterances, setUtterances] = useState<MeetingUtteranceItem[]>([]);
  const [partialCaption, setPartialCaption] = useState<PartialCaptionEvent | null>(null);
  const [speakingLevels, setSpeakingLevels] = useState<Record<string, number>>({});

  // Media & Interpreter state (Single unified `language` per participant!)
  const [micMuted, setMicMuted] = useState(config.initialMicMuted);
  const [camEnabled, setCamEnabled] = useState(config.initialCamEnabled);
  const [screenSharing, setScreenSharing] = useState(false);
  const [language, setLanguage] = useState(config.language);
  const [ttsVoice, setTtsVoice] = useState(config.ttsVoice);
  const [registerStyle, setRegisterStyle] = useState<JapaneseRegister>(config.registerStyle);
  const [autoTts, setAutoTts] = useState(config.autoTts);
  const [originalAudioVolume, setOriginalAudioVolume] = useState(0.1); // Duck original audio so AI interpreter is clear!

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [localSpectrum, setLocalSpectrum] = useState<number[]>(() => new Array(24).fill(0));
  const [aiSpeakingSpeakerId, setAiSpeakingSpeakerId] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const micMutedRef = useRef(micMuted);
  micMutedRef.current = micMuted;

  const preferencesRef = useRef({
    displayName: config.displayName,
    language,
    ttsVoice,
    registerStyle,
    autoTts,
  });
  preferencesRef.current = {
    displayName: config.displayName,
    language,
    ttsVoice,
    registerStyle,
    autoTts,
  };

  const onMeetingEndedRef = useRef(onMeetingEnded);
  onMeetingEndedRef.current = onMeetingEnded;
  const initialConfigRef = useRef(config);
  initialConfigRef.current = config;

  // Subscribe to AI Interpreter Audio Queue state
  useEffect(() => {
    return interpreterAudioQueue.subscribe(({ playing, speakerId }) => {
      setAiSpeakingSpeakerId(playing ? speakerId : null);
    });
  }, []);

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  // Create or retrieve RTCPeerConnection for a remote participant
  const getOrCreatePeer = useCallback(
    (remoteId: string, initiator: boolean): RTCPeerConnection => {
      const existing = peersRef.current.get(remoteId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      peersRef.current.set(remoteId, pc);

      // Attach local camera/mic tracks if present
      const stream = screenStreamRef.current || localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendJson({
            type: 'webrtc_ice',
            targetId: remoteId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        const [remoteStream] = ev.streams;
        if (remoteStream) {
          setRemoteStreams((prev) => ({ ...prev, [remoteId]: remoteStream }));
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          peersRef.current.delete(remoteId);
        }
      };

      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            if (pc.localDescription) {
              sendJson({
                type: 'webrtc_offer',
                targetId: remoteId,
                sdp: pc.localDescription,
              });
            }
          })
          .catch(() => undefined);
      }

      return pc;
    },
    [sendJson],
  );

  // Sync local media (Camera + Microphone) AND Smart Hands-Free VAD Speech Segmenter
  useEffect(() => {
    if (!joined) return;
    let cancelled = false;
    let audioCtx: AudioContext | null = null;
    let processor: ScriptProcessorNode | null = null;
    let analyser: AnalyserNode | null = null;
    let rafId = 0;

    const setupMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: config.initialCamEnabled
            ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
            : false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        stream.getAudioTracks().forEach((t) => {
          t.enabled = !micMutedRef.current;
        });

        localStreamRef.current = stream;
        setLocalStream(stream);

        // Attach tracks to any already-connected peers
        peersRef.current.forEach((pc, remoteId) => {
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          pc.createOffer()
            .then((o) => pc.setLocalDescription(o))
            .then(() => {
              if (pc.localDescription) {
                sendJson({ type: 'webrtc_offer', targetId: remoteId, sdp: pc.localDescription });
              }
            })
            .catch(() => undefined);
        });

        // Smart Hands-Free Voice Activity Detector (VAD) + 16kHz PCM16 Utterance Segmenter
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.8;

        processor = audioCtx.createScriptProcessor(4096, 1, 1);
        let speechFrames: Float32Array[] = [];
        let speakingNow = false;
        let lastVoiceTs = 0;
        let segmentStartTs = 0;

        const flushSpeechSegment = () => {
          if (speechFrames.length < 4 || !audioCtx) {
            speechFrames = [];
            return;
          }
          const total = speechFrames.reduce((acc, f) => acc + f.length, 0);
          const merged = new Float32Array(total);
          let off = 0;
          for (const f of speechFrames) {
            merged.set(f, off);
            off += f.length;
          }
          speechFrames = [];
          const pcm16 = float32ToPcm16Buffer(merged, audioCtx.sampleRate, 16000);
          sendJson({
            type: 'speech_audio',
            audioBase64: arrayBufferToBase64(pcm16),
            mimeType: 'audio/pcm',
            sampleRate: 16000,
          });
        };

        processor.onaudioprocess = (ev) => {
          if (micMutedRef.current) {
            if (speakingNow) {
              speakingNow = false;
              speechFrames = [];
              sendJson({ type: 'speaking_state', isSpeaking: false, level: 0 });
            }
            return;
          }

          const input = ev.inputBuffer.getChannelData(0);
          let sumSq = 0;
          for (let i = 0; i < input.length; i++) sumSq += input[i] * input[i];
          const rms = Math.sqrt(sumSq / Math.max(1, input.length));
          const now = Date.now();

          const VOICE_THRESHOLD = 0.016;
          const SILENCE_HOLD_MS = 880;
          const MAX_SEGMENT_MS = 7500;

          if (rms >= VOICE_THRESHOLD) {
            lastVoiceTs = now;
            if (!speakingNow) {
              speakingNow = true;
              segmentStartTs = now;
              sendJson({ type: 'speaking_state', isSpeaking: true, level: Math.min(1, rms * 8) });
            }
            const copy = new Float32Array(input.length);
            copy.set(input);
            speechFrames.push(copy);

            if (now - segmentStartTs >= MAX_SEGMENT_MS) {
              flushSpeechSegment();
              segmentStartTs = now;
            }
          } else if (speakingNow) {
            const copy = new Float32Array(input.length);
            copy.set(input);
            speechFrames.push(copy);

            if (now - lastVoiceTs >= SILENCE_HOLD_MS) {
              speakingNow = false;
              sendJson({ type: 'speaking_state', isSpeaking: false, level: 0 });
              flushSpeechSegment();
            }
          }
        };

        source.connect(analyser);
        analyser.connect(processor);
        processor.connect(audioCtx.destination);

        const freq = new Uint8Array(analyser.frequencyBinCount);
        let lastUiTick = 0;
        let prevLevel = 0;
        const tickSpectrum = (ts: number) => {
          if (!analyser || cancelled) return;
          if (ts - lastUiTick >= 110) {
            lastUiTick = ts;
            if (micMutedRef.current) {
              if (prevLevel !== 0) {
                prevLevel = 0;
                setLocalAudioLevel(0);
              }
            } else {
              analyser.getByteFrequencyData(freq);
              const spec: number[] = [];
              let sum = 0;
              for (let i = 0; i < 24; i++) {
                const v = (freq[Math.floor((i / 24) * 40)] || 0) / 255;
                spec.push(v);
                sum += v;
              }
              const nextLevel = Math.min(1, (sum / 24) * 1.6);
              if (Math.abs(nextLevel - prevLevel) > 0.015 || nextLevel > 0.04) {
                prevLevel = nextLevel;
                setLocalSpectrum(spec);
                setLocalAudioLevel(nextLevel);
              } else if (prevLevel !== 0) {
                prevLevel = 0;
                setLocalAudioLevel(0);
              }
            }
          }
          rafId = requestAnimationFrame(tickSpectrum);
        };
        rafId = requestAnimationFrame(tickSpectrum);
      } catch {
        // Allow joining in listen/text mode even if user has no webcam/mic hardware
      }
    };

    void setupMedia();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      processor?.disconnect();
      analyser?.disconnect();
      audioCtx?.close().catch(() => undefined);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      interpreterAudioQueue.clear();
    };
  }, [joined, config.initialCamEnabled, sendJson]);

  // Connect to Meeting Room WebSocket (`/ws/meetings/:roomCode`) — stable single connection!
  useEffect(() => {
    if (!joined || !roomCode) return;
    let disposed = false;
    let reconnectTimer: number | null = null;

    const openSocket = () => {
      if (disposed) return;
      const cfg = initialConfigRef.current;
      const qs = new URLSearchParams({
        participantId: myId,
        name: cfg.displayName,
        language: preferencesRef.current.language,
        ttsVoice: preferencesRef.current.ttsVoice,
        registerStyle: preferencesRef.current.registerStyle,
        autoTts: String(preferencesRef.current.autoTts),
      });

      const ws = new WebSocket(
        buildWsUrl(`/ws/meetings/${encodeURIComponent(roomCode.toLowerCase())}?${qs.toString()}`),
      );
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'update_preferences',
            micMuted: micMutedRef.current,
            camEnabled: cfg.initialCamEnabled,
          }),
        );
      };

      ws.onmessage = async (ev) => {
        if (disposed || typeof ev.data !== 'string') return;
        try {
          const msg = JSON.parse(ev.data);
          const type = msg.type as string;

          if (type === 'room_joined') {
            setSessionId(msg.sessionId || null);
            setRoomTitle(msg.title || 'AI Multilingual Meeting');
            const list = (msg.participants as ParticipantPresence[]) || [];
            setParticipants(list);

            const hist = ((msg.recentUtterances as MeetingUtteranceItem[]) || []).map((u) => {
              const targetL = preferencesRef.current.language;
              const translated =
                u.translatedText ||
                u.translations?.[targetL] ||
                u.originalText;
              return { ...u, translatedText: translated, targetLang: targetL };
            });
            setUtterances(hist);

            for (const p of list) {
              if (p.participantId !== myId) {
                getOrCreatePeer(p.participantId, true);
              }
            }
          } else if (type === 'participant_joined') {
            setParticipants((msg.participants as ParticipantPresence[]) || []);
          } else if (type === 'participant_left') {
            const leftId = msg.participantId as string;
            setParticipants((msg.participants as ParticipantPresence[]) || []);
            const pc = peersRef.current.get(leftId);
            if (pc) {
              pc.close();
              peersRef.current.delete(leftId);
            }
            setRemoteStreams((prev) => {
              const copy = { ...prev };
              delete copy[leftId];
              return copy;
            });
          } else if (type === 'participant_updated') {
            setParticipants((msg.participants as ParticipantPresence[]) || []);
          } else if (type === 'speaking_state') {
            const pid = msg.participantId as string;
            const isSpk = Boolean(msg.isSpeaking);
            const lvl = Number(msg.level || 0);
            setSpeakingLevels((prev) => ({ ...prev, [pid]: isSpk ? Math.max(0.25, lvl) : 0 }));
            setParticipants((prev) =>
              prev.map((p) => (p.participantId === pid ? { ...p, isSpeaking: isSpk } : p)),
            );
          } else if (type === 'webrtc_offer' && msg.fromId && msg.sdp) {
            const pc = getOrCreatePeer(msg.fromId as string, false);
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (pc.localDescription) {
              sendJson({
                type: 'webrtc_answer',
                targetId: msg.fromId,
                sdp: pc.localDescription,
              });
            }
          } else if (type === 'webrtc_answer' && msg.fromId && msg.sdp) {
            const pc = peersRef.current.get(msg.fromId as string);
            if (pc) {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            }
          } else if (type === 'webrtc_ice' && msg.fromId && msg.candidate) {
            const pc = peersRef.current.get(msg.fromId as string);
            if (pc) {
              await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => undefined);
            }
          } else if (type === 'partial_caption') {
            setPartialCaption(msg as PartialCaptionEvent);
          } else if (type === 'meeting_utterance') {
            setPartialCaption(null);
            const item = msg as MeetingUtteranceItem;
            setUtterances((prev) => [...prev, item]);
            if (item.speakerId !== myId && item.tts?.audioBase64 && preferencesRef.current.autoTts) {
              interpreterAudioQueue.enqueue({
                id: item.id,
                speakerId: item.speakerId,
                audioBase64: item.tts.audioBase64,
                mimeType: item.tts.mimeType || 'audio/wav',
              });
            }
          } else if (type === 'meeting_ended') {
            onMeetingEndedRef.current?.();
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = (ev) => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        setConnected(false);
        if (!disposed && ev.code !== 4404 && ev.code !== 1000) {
          reconnectTimer = window.setTimeout(openSocket, 2000);
        }
      };
    };

    openSocket();

    const pingTimer = window.setInterval(() => {
      sendJson({ type: 'ping' });
    }, 22000);

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      window.clearInterval(pingTimer);
      if (wsRef.current) {
        wsRef.current.close(1000, 'Left room');
        wsRef.current = null;
      }
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
    };
  }, [joined, roomCode, myId, getOrCreatePeer, sendJson]);

  // Actions: Toggle Mic, Toggle Camera, Toggle Screen Share, Update Language Preferences, Send Chat/Speech
  const toggleMic = useCallback(() => {
    const nextMuted = !micMutedRef.current;
    micMutedRef.current = nextMuted;
    setMicMuted(nextMuted);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    sendJson({ type: 'update_preferences', micMuted: nextMuted });
  }, [sendJson]);

  const toggleCamera = useCallback(async () => {
    const nextCam = !camEnabled;
    if (nextCam) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        });
        const videoTrack = camStream.getVideoTracks()[0];
        if (videoTrack) {
          if (localStreamRef.current) {
            localStreamRef.current.getVideoTracks().forEach((old) => {
              old.stop();
              localStreamRef.current?.removeTrack(old);
            });
            localStreamRef.current.addTrack(videoTrack);
            setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
          } else {
            localStreamRef.current = camStream;
            setLocalStream(camStream);
          }

          peersRef.current.forEach((pc, remoteId) => {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
            if (sender) {
              sender.replaceTrack(videoTrack).catch(() => undefined);
            } else if (localStreamRef.current) {
              pc.addTrack(videoTrack, localStreamRef.current);
              pc.createOffer()
                .then((o) => pc.setLocalDescription(o))
                .then(() => {
                  if (pc.localDescription) {
                    sendJson({ type: 'webrtc_offer', targetId: remoteId, sdp: pc.localDescription });
                  }
                })
                .catch(() => undefined);
            }
          });
          setCamEnabled(true);
          sendJson({ type: 'update_preferences', camEnabled: true });
        }
      } catch {
        // Camera unavailable
      }
    } else {
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current?.removeTrack(t);
      });
      if (localStreamRef.current) {
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      }
      setCamEnabled(false);
      sendJson({ type: 'update_preferences', camEnabled: false });
    }
  }, [camEnabled, sendJson]);

  const toggleScreenShare = useCallback(async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && camTrack) sender.replaceTrack(camTrack).catch(() => undefined);
      });
      if (localStreamRef.current) {
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      }
      sendJson({ type: 'update_preferences', screenSharing: false });
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;
      screenStreamRef.current = displayStream;
      setScreenSharing(true);

      const combined = new MediaStream([
        screenTrack,
        ...(localStreamRef.current?.getAudioTracks() || []),
      ]);
      setLocalStream(combined);

      peersRef.current.forEach((pc, remoteId) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          sender.replaceTrack(screenTrack).catch(() => undefined);
        } else {
          pc.addTrack(screenTrack, combined);
          pc.createOffer()
            .then((o) => pc.setLocalDescription(o))
            .then(() => {
              if (pc.localDescription) {
                sendJson({ type: 'webrtc_offer', targetId: remoteId, sdp: pc.localDescription });
              }
            })
            .catch(() => undefined);
        }
      });

      screenTrack.onended = () => {
        screenStreamRef.current = null;
        setScreenSharing(false);
        if (localStreamRef.current) {
          setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
        }
        sendJson({ type: 'update_preferences', screenSharing: false });
      };

      sendJson({ type: 'update_preferences', screenSharing: true });
    } catch {
      // User cancelled screen picker
    }
  }, [screenSharing, sendJson]);

  const updateLanguagePreferences = useCallback(
    (patch: {
      language?: string;
      ttsVoice?: string;
      registerStyle?: JapaneseRegister;
      autoTts?: boolean;
    }) => {
      if (patch.language !== undefined) setLanguage(patch.language);
      if (patch.ttsVoice !== undefined) setTtsVoice(patch.ttsVoice);
      if (patch.registerStyle !== undefined) setRegisterStyle(patch.registerStyle);
      if (patch.autoTts !== undefined) setAutoTts(patch.autoTts);
      sendJson({ type: 'update_preferences', ...patch });
    },
    [sendJson],
  );

  const sendSpeechText = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      sendJson({ type: 'speech_text', text: clean });
    },
    [sendJson],
  );

  return {
    connected,
    myId,
    sessionId,
    roomTitle,
    participants,
    utterances,
    partialCaption,
    speakingLevels,
    micMuted,
    camEnabled,
    screenSharing,
    language,
    ttsVoice,
    registerStyle,
    autoTts,
    originalAudioVolume,
    setOriginalAudioVolume,
    localStream,
    remoteStreams,
    localAudioLevel,
    localSpectrum,
    aiSpeakingSpeakerId,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    updateLanguagePreferences,
    sendSpeechText,
  };
}
