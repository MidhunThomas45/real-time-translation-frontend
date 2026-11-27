import { useCallback, useEffect, useRef, useState } from 'react';
import { encodeWavBlobFromPcm16, float32ToPcm16Buffer } from '@/lib/audio';

export interface AudioRecorderOptions {
  /** Called periodically when streaming chunks (e.g., every ~3.2s in continuous listening mode) */
  onPcmChunk?: (pcm16Buffer: ArrayBuffer) => void;
  chunkIntervalMs?: number;
}

export interface AudioRecorderResult {
  isRecording: boolean;
  audioLevel: number; // Normalized 0..1 RMS energy
  spectrum: number[]; // 24-band normalized 0..1 spectrum for Aurora Wave visualizer
  durationSec: number;
  error: string | null;
  startRecording: () => Promise<boolean>;
  stopRecording: () => Promise<{ pcm16Buffer: ArrayBuffer; wavBlob: Blob } | null>;
}

const EMPTY_SPECTRUM = new Array<number>(24).fill(0);

export function useAudioRecorder(options: AudioRecorderOptions = {}): AudioRecorderResult {
  const { onPcmChunk, chunkIntervalMs = 3200 } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [spectrum, setSpectrum] = useState<number[]>(EMPTY_SPECTRUM);
  const [durationSec, setDurationSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunkTimerRef = useRef<number | null>(null);

  const fullSamplesRef = useRef<Float32Array[]>([]);
  const chunkSamplesRef = useRef<Float32Array[]>([]);
  const sampleRateRef = useRef<number>(16000);
  const onPcmChunkRef = useRef(onPcmChunk);
  onPcmChunkRef.current = onPcmChunk;

  const cleanup = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (chunkTimerRef.current) {
      window.clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
    setAudioLevel(0);
    setSpectrum(EMPTY_SPECTRUM);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const mergeFloat32 = (chunks: Float32Array[]): Float32Array => {
    const total = chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    return merged;
  };

  const startRecording = useCallback(async (): Promise<boolean> => {
    setError(null);
    fullSamplesRef.current = [];
    chunkSamplesRef.current = [];
    setDurationSec(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      sampleRateRef.current = ctx.sampleRate;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      analyserRef.current = analyser;

      const processor = ctx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        fullSamplesRef.current.push(copy);
        chunkSamplesRef.current.push(copy);
      };

      source.connect(analyser);
      analyser.connect(processor);
      processor.connect(ctx.destination);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const updateVisuals = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(freqData);
        const bands = 24;
        const nextSpec: number[] = [];
        let sum = 0;
        const usableBins = Math.min(freqData.length, 48);
        for (let i = 0; i < bands; i++) {
          const binIdx = Math.floor((i / bands) * usableBins);
          const val = (freqData[binIdx] || 0) / 255;
          nextSpec.push(val);
          sum += val;
        }
        setSpectrum(nextSpec);
        setAudioLevel(Math.min(1, (sum / bands) * 1.65));
        rafRef.current = requestAnimationFrame(updateVisuals);
      };
      rafRef.current = requestAnimationFrame(updateVisuals);

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setDurationSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      if (onPcmChunkRef.current) {
        chunkTimerRef.current = window.setInterval(() => {
          if (chunkSamplesRef.current.length === 0) return;
          const raw = mergeFloat32(chunkSamplesRef.current);
          chunkSamplesRef.current = [];
          // Skip near-total silence to avoid wasted requests
          let rms = 0;
          for (let i = 0; i < raw.length; i++) rms += raw[i] * raw[i];
          rms = Math.sqrt(rms / Math.max(1, raw.length));
          if (rms < 0.006) return;
          const pcm = float32ToPcm16Buffer(raw, sampleRateRef.current, 16000);
          onPcmChunkRef.current?.(pcm);
        }, chunkIntervalMs);
      }

      setIsRecording(true);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone access denied';
      setError(msg);
      cleanup();
      return false;
    }
  }, [chunkIntervalMs, cleanup]);

  const stopRecording = useCallback(async (): Promise<{
    pcm16Buffer: ArrayBuffer;
    wavBlob: Blob;
  } | null> => {
    const samples = mergeFloat32(fullSamplesRef.current);
    const inputRate = sampleRateRef.current;
    cleanup();
    fullSamplesRef.current = [];
    chunkSamplesRef.current = [];

    if (samples.length === 0) return null;
    const pcm16Buffer = float32ToPcm16Buffer(samples, inputRate, 16000);
    const wavBlob = encodeWavBlobFromPcm16(pcm16Buffer, 16000);
    return { pcm16Buffer, wavBlob };
  }, [cleanup]);

  return {
    isRecording,
    audioLevel,
    spectrum,
    durationSec,
    error,
    startRecording,
    stopRecording,
  };
}
