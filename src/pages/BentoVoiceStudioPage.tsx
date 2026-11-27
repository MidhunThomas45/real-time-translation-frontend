import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Check,
  Copy,
  Eraser,
  Sparkles,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { CenteredVoiceTrigger } from '@/components/common/CenteredVoiceTrigger';
import { FuriganaText } from '@/components/common/FuriganaText';
import { RegisterSelector } from '@/components/common/RegisterSelector';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useTranslateSocket } from '@/hooks/useTranslateSocket';
import { playBase64Audio } from '@/lib/audio';
import { cn } from '@/lib/cn';
import { sessionService } from '@/services/sessionService';
import { translateService } from '@/services/translateService';
import { voiceService } from '@/services/voiceService';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { JapaneseMetadata } from '@/types/api';

interface StudioHistoryItem {
  id: string;
  english: string;
  japanese: string;
  romaji?: string | null;
  furigana?: string | null;
  direction: 'en-to-ja' | 'ja-to-en';
  latencyMs?: number;
}

const SAMPLE_PHRASES = [
  { label: 'Travel · Station', text: 'Excuse me, which platform goes to Tokyo Station on the Shinkansen?', lang: 'en' as const },
  { label: 'Business · Sync', text: 'Let us review the Q4 deployment timeline and confirm each owner today.', lang: 'en' as const },
  { label: '日本語 · 会議', text: '来週の金曜日に本番環境へリリースする予定です。ご確認をお願いします。', lang: 'ja' as const },
  { label: '日本語 · 挨拶', text: '本日はお忙しい中、お時間をいただきありがとうございます。', lang: 'ja' as const },
];

export function BentoVoiceStudioPage() {
  const navigate = useNavigate();
  const {
    ttsVoice,
    setTtsVoice,
    autoSpeak,
    highQualityTts,
    showRomaji,
    setShowRomaji,
    showFurigana,
    setShowFurigana,
    japaneseOptions,
    setRegisterStyle,
  } = useWorkspaceStore();

  const [englishText, setEnglishText] = useState('');
  const [japaneseText, setJapaneseText] = useState('');
  const [jaMeta, setJaMeta] = useState<JapaneseMetadata | null>(null);
  const [activeSide, setActiveSide] = useState<'en' | 'ja'>('en');
  const [preferredDirection, setPreferredDirection] = useState<'auto' | 'en-ja' | 'ja-en'>('auto');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedSide, setCopiedSide] = useState<'en' | 'ja' | null>(null);
  const [history, setHistory] = useState<StudioHistoryItem[]>([]);

  const debounceRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { data: voicesData } = useQuery({
    queryKey: ['voices', 'studio'],
    queryFn: () => voiceService.listVoices({ includeCatalog: false }),
    staleTime: 60000,
  });

  const { connected: wsConnected, sendConfig, sendText } = useTranslateSocket({
    enabled: true,
    onResult: (res) => {
      setLatencyMs(Math.round(res.latencyMs || 0));
      if (res.jaMeta) setJaMeta(res.jaMeta);
      if (res.targetLang === 'ja') {
        setJapaneseText(res.translatedText);
      } else {
        setEnglishText(res.translatedText);
      }
      if (!res.partial && res.translatedText) {
        const isEnToJa = res.targetLang === 'ja';
        const enVal = isEnToJa ? res.shownText || res.sourceText : res.translatedText;
        const jaVal = isEnToJa ? res.translatedText : res.shownText || res.sourceText;
        setHistory((prev) => [
          {
            id: `${Date.now()}`,
            english: enVal,
            japanese: jaVal,
            romaji: res.jaMeta?.romaji,
            furigana: res.jaMeta?.furigana,
            direction: isEnToJa ? 'en-to-ja' : 'ja-to-en',
            latencyMs: Math.round(res.latencyMs || 0),
          },
          ...prev.slice(0, 7),
        ]);
      }
    },
  });

  useEffect(() => {
    const src = preferredDirection === 'en-ja' ? 'en' : preferredDirection === 'ja-en' ? 'ja' : 'auto';
    const dst = preferredDirection === 'ja-en' ? 'en' : 'ja';
    sendConfig(src, dst, japaneseOptions);
  }, [preferredDirection, japaneseOptions, sendConfig]);

  const recorder = useAudioRecorder();

  const speakText = async (text: string, lang: 'en' | 'ja') => {
    if (!text.trim()) return;
    setIsSpeaking(true);
    try {
      const preview = await voiceService.previewVoice({
        voice: ttsVoice,
        language: lang,
        text: text.trim(),
        highQuality: highQualityTts,
      });
      if (preview.audioBase64) {
        await playBase64Audio(preview.audioBase64, preview.mimeType);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Voice synthesis failed');
    } finally {
      setIsSpeaking(false);
    }
  };

  const triggerTextTranslation = async (
    text: string,
    fromLang: 'en' | 'ja',
    partial: boolean,
    speakOutput = false,
  ) => {
    const clean = text.trim();
    const toLang = fromLang === 'en' ? 'ja' : 'en';
    if (!clean) {
      if (toLang === 'ja') setJapaneseText('');
      else setEnglishText('');
      setJaMeta(null);
      return;
    }

    if (wsConnected && !speakOutput) {
      const sent = sendText(clean, partial, fromLang, toLang);
      if (sent) return;
    }

    if (partial) return;
    setIsProcessing(true);
    try {
      if (speakOutput && autoSpeak) {
        const spk = await translateService.speakInterpret({
          text: clean,
          sourceLang: fromLang,
          targetLang: toLang,
          voice: ttsVoice,
          highQualityTts,
          japaneseOptions,
          synthesizeAudio: true,
        });
        const res = spk.translation;
        setLatencyMs(Math.round(res.latencyMs || 0));
        setJaMeta(res.jaMeta || null);
        if (toLang === 'ja') setJapaneseText(res.translatedText);
        else setEnglishText(res.translatedText);

        setHistory((prev) => [
          {
            id: `${Date.now()}`,
            english: fromLang === 'en' ? clean : res.translatedText,
            japanese: fromLang === 'ja' ? clean : res.translatedText,
            romaji: res.jaMeta?.romaji,
            furigana: res.jaMeta?.furigana,
            direction: fromLang === 'en' ? 'en-to-ja' : 'ja-to-en',
            latencyMs: Math.round(res.latencyMs || 0),
          },
          ...prev.slice(0, 7),
        ]);

        if (spk.tts?.audioBase64) {
          setIsSpeaking(true);
          await playBase64Audio(spk.tts.audioBase64, spk.tts.mimeType).catch(() => undefined);
          setIsSpeaking(false);
        }
      } else {
        const res = await translateService.translateText({
          text: clean,
          sourceLang: fromLang,
          targetLang: toLang,
          partial: false,
          japaneseOptions,
        });
        setLatencyMs(Math.round(res.latencyMs || 0));
        setJaMeta(res.jaMeta || null);
        if (toLang === 'ja') setJapaneseText(res.translatedText);
        else setEnglishText(res.translatedText);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardInput = (val: string, lang: 'en' | 'ja') => {
    setActiveSide(lang);
    if (lang === 'en') setEnglishText(val);
    else setJapaneseText(val);

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!val.trim()) {
      if (lang === 'en') setJapaneseText('');
      else setEnglishText('');
      setJaMeta(null);
      return;
    }

    // Immediate partial subtitle over WS while typing, followed by context-rich final translation
    triggerTextTranslation(val, lang, true, false);
    debounceRef.current = window.setTimeout(() => {
      triggerTextTranslation(val, lang, false, false);
    }, 520);
  };

  const processAudioBlob = async (blob: Blob, filename = 'voice.wav') => {
    setIsProcessing(true);
    try {
      const sourceLang =
        preferredDirection === 'en-ja' ? 'en' : preferredDirection === 'ja-en' ? 'ja' : 'auto';
      const targetLang = preferredDirection === 'ja-en' ? 'en' : 'ja';

      const res = await translateService.translateAudio({
        file: blob,
        filename,
        sourceLang,
        targetLang,
        registerStyle: japaneseOptions.register_style,
        synthesizeTts: autoSpeak,
        voice: ttsVoice,
      });

      if (res.isSilence || !res.transcript) {
        toast.message('No speech detected in audio clip');
        return;
      }

      const det = (res.detectedSourceLang || 'en').toLowerCase();
      const isJaSource = det.startsWith('ja');
      const enOut = isJaSource ? res.translatedText || '' : res.transcript;
      const jaOut = isJaSource ? res.transcript : res.translatedText || '';

      setEnglishText(enOut);
      setJapaneseText(jaOut);
      setActiveSide(isJaSource ? 'ja' : 'en');
      setJaMeta(res.jaMeta || null);
      if (typeof res.latencyMs === 'number') setLatencyMs(Math.round(res.latencyMs));

      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          english: enOut,
          japanese: jaOut,
          romaji: res.jaMeta?.romaji,
          furigana: res.jaMeta?.furigana,
          direction: isJaSource ? 'ja-to-en' : 'en-to-ja',
          latencyMs: res.latencyMs ? Math.round(res.latencyMs) : undefined,
        },
        ...prev.slice(0, 7),
      ]);

      if (autoSpeak && res.tts?.audioBase64) {
        setIsSpeaking(true);
        await playBase64Audio(res.tts.audioBase64, res.tts.mimeType).catch(() => undefined);
        setIsSpeaking(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Audio translation failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleVoice = async () => {
    if (recorder.isRecording) {
      const captured = await recorder.stopRecording();
      if (captured?.wavBlob) {
        await processAudioBlob(captured.wavBlob, 'mic-capture.wav');
      }
    } else {
      const ok = await recorder.startRecording();
      if (!ok) {
        toast.error('Microphone permission is required for live voice translation');
      }
    }
  };

  const handleCycleDirection = () => {
    setPreferredDirection((prev) =>
      prev === 'auto' ? 'en-ja' : prev === 'en-ja' ? 'ja-en' : 'auto',
    );
  };

  const copyCard = (lang: 'en' | 'ja') => {
    const val = lang === 'en' ? englishText : japaneseText;
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedSide(lang);
    setTimeout(() => setCopiedSide(null), 1500);
  };

  const handleStartLiveRoom = async () => {
    try {
      const session = await sessionService.createSession({
        title: 'EN ↔ JP Bilingual Conversation',
        sourceLang: 'auto',
        targetLang: 'ja',
        ttsVoice,
        japaneseOptions,
      });
      navigate(`/sessions/${session.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not start session');
    }
  };

  const featuredVoices = voicesData?.featuredVoices || [
    { id: 'Kore', displayName: 'Kore (JP/EN Clear)' },
    { id: 'Puck', displayName: 'Puck (Conversational)' },
    { id: 'ja-jp-advisor-2', displayName: 'JP Native Advisor (F)' },
    { id: 'Aoede', displayName: 'Aoede (Articulate)' },
    { id: 'Charon', displayName: 'Charon (Executive)' },
  ];

  const directionLabel =
    preferredDirection === 'auto'
      ? 'AUTO EN ⇄ JP'
      : preferredDirection === 'en-ja'
        ? 'EN → 日本語'
        : '日本語 → EN';

  return (
    <div className="space-y-4 pb-8">
      {/* Top Minimalist Bento Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RegisterSelector
          value={japaneseOptions.register_style}
          onChange={setRegisterStyle}
        />

        <div className="flex flex-wrap items-center gap-2">
          {/* Furigana & Romaji Pills */}
          <button
            type="button"
            onClick={() => setShowFurigana(!showFurigana)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer glass-pill',
              showFurigana
                ? 'text-indigo-600 dark:text-indigo-300 border-indigo-400/40'
                : 'text-slate-500',
            )}
          >
            振り仮名 Furigana
          </button>

          <button
            type="button"
            onClick={() => setShowRomaji(!showRomaji)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer glass-pill',
              showRomaji
                ? 'text-indigo-600 dark:text-indigo-300 border-indigo-400/40'
                : 'text-slate-500',
            )}
          >
            Romaji
          </button>

          {/* Gemini Neural Voice Selector */}
          <select
            value={ttsVoice}
            onChange={(e) => setTtsVoice(e.target.value)}
            aria-label="Interpreter Voice"
            className="rounded-full px-3 py-1.5 text-xs font-semibold glass-pill bg-transparent focus:outline-none cursor-pointer"
          >
            {featuredVoices.map((v) => (
              <option key={v.id} value={v.id} className="bg-white dark:bg-slate-900">
                Voice: {v.displayName}
              </option>
            ))}
          </select>

          {/* Latency / Stream Indicator */}
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-mono-code text-slate-500 dark:text-slate-400 glass-pill">
            <Zap className={cn('h-3 w-3', wsConnected ? 'text-emerald-500' : 'text-amber-500')} />
            {latencyMs ? `${latencyMs}ms` : wsConnected ? 'WS Ready' : 'REST'}
          </span>
        </div>
      </div>

      {/* HERO BENTO SPLIT-SCREEN: Dual Clear Cards (English | Japanese) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch relative">
        {/* LEFT BENTO CARD — ENGLISH */}
        <section
          className={cn(
            'bento-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-h-[290px] transition-all',
            activeSide === 'en' && 'ring-2 ring-indigo-500/25',
          )}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 items-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-950 px-3 text-xs font-bold tracking-wide">
                  ENGLISH
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                  en-US
                </span>
              </div>

              <div className="flex items-center gap-1">
                {englishText && (
                  <>
                    <button
                      type="button"
                      onClick={() => speakText(englishText, 'en')}
                      className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 transition cursor-pointer"
                      title="Listen in English"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyCard('en')}
                      className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                      title="Copy English text"
                    >
                      {copiedSide === 'en' ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEnglishText('');
                        setJapaneseText('');
                        setJaMeta(null);
                      }}
                      className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                      title="Clear cards"
                    >
                      <Eraser className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <textarea
              value={englishText}
              onChange={(e) => handleCardInput(e.target.value, 'en')}
              placeholder="Speak or type in English…"
              rows={5}
              className="w-full resize-none bg-transparent text-xl sm:text-2xl font-medium leading-relaxed tracking-tight placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200/60 dark:border-white/6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            {jaMeta?.subject_inferred ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 text-[11px] font-medium">
                <Sparkles className="h-3 w-3" />
                Inferred Subject: {jaMeta.subject_inferred}
              </span>
            ) : (
              <span>Type or tap mic for instant Japanese interpretation</span>
            )}

            {englishText.trim() && (
              <button
                type="button"
                onClick={() => triggerTextTranslation(englishText, 'en', false, true)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Interpret & Speak JP →
              </button>
            )}
          </div>
        </section>

        {/* RIGHT BENTO CARD — JAPANESE (日本語) */}
        <section
          className={cn(
            'bento-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-h-[290px] transition-all',
            activeSide === 'ja' && 'ring-2 ring-indigo-500/25',
          )}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 items-center rounded-full bg-indigo-600 text-white px-3 text-xs font-bold tracking-wide font-jp">
                  日本語 · JAPANESE
                </span>
                {jaMeta?.detected_politeness && (
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {jaMeta.detected_politeness}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {japaneseText && (
                  <>
                    <button
                      type="button"
                      onClick={() => speakText(japaneseText, 'ja')}
                      className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 transition cursor-pointer"
                      title="Listen in Japanese"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyCard('ja')}
                      className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                      title="Copy Japanese text"
                    >
                      {copiedSide === 'ja' ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Furigana Ruby Display when Furigana metadata is available & user isn't actively editing JA */}
            {showFurigana && jaMeta?.furigana && activeSide === 'en' && japaneseText ? (
              <div className="py-1 text-xl sm:text-2xl font-medium text-slate-900 dark:text-white">
                <FuriganaText text={japaneseText} furigana={jaMeta.furigana} showFurigana />
              </div>
            ) : null}

            <textarea
              value={japaneseText}
              onChange={(e) => handleCardInput(e.target.value, 'ja')}
              placeholder="日本語で話すか入力してください…"
              rows={showFurigana && jaMeta?.furigana && activeSide === 'en' ? 2 : 5}
              className={cn(
                'w-full resize-none bg-transparent font-jp leading-relaxed placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none',
                showFurigana && jaMeta?.furigana && activeSide === 'en'
                  ? 'text-sm text-slate-500 dark:text-slate-400'
                  : 'text-xl sm:text-2xl font-medium',
              )}
            />
          </div>

          {/* Hepburn Romaji + Quick Interpret */}
          <div className="pt-3 border-t border-slate-200/60 dark:border-white/6 space-y-1.5">
            {showRomaji && jaMeta?.romaji && japaneseText && (
              <p className="text-xs font-mono-code text-indigo-600/90 dark:text-indigo-300/90 leading-relaxed">
                {jaMeta.romaji}
              </p>
            )}
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-jp">自動双方向翻訳 (JA ⇄ EN)</span>
              {japaneseText.trim() && (
                <button
                  type="button"
                  onClick={() => triggerTextTranslation(japaneseText, 'ja', false, true)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  ← Interpret & Speak EN
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* PROMINENT CENTERED VOICE TRIGGER + AURORA AUDIO WAVES */}
      <CenteredVoiceTrigger
        isRecording={recorder.isRecording}
        isSpeaking={isSpeaking}
        isProcessing={isProcessing}
        audioLevel={recorder.audioLevel}
        spectrum={recorder.spectrum}
        durationSec={recorder.durationSec}
        directionBadge={directionLabel}
        onToggleRecord={handleToggleVoice}
        onSwapDirection={handleCycleDirection}
      />

      {/* Secondary Bento Row: Instant Sample Phrases + Audio Upload + Launch Full Session Room */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Quick Phrase Bento Card */}
        <div className="bento-card rounded-3xl p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Instant Bilingual Try-Out Phrases
            </span>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.wav,.mp3,.webm,.ogg,.pcm"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processAudioBlob(file, file.name);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Translate Audio File
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SAMPLE_PHRASES.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setActiveSide(p.lang);
                  if (p.lang === 'en') setEnglishText(p.text);
                  else setJapaneseText(p.text);
                  triggerTextTranslation(p.text, p.lang, false, false);
                }}
                className="rounded-2xl border border-slate-200/75 dark:border-white/8 bg-white/60 dark:bg-slate-900/40 px-3.5 py-2.5 text-left hover:border-indigo-400 transition cursor-pointer"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {p.label}
                </div>
                <div className="mt-0.5 text-xs text-slate-700 dark:text-slate-200 line-clamp-1 font-jp">
                  {p.text}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Continuous Meeting Room CTA Bento Card */}
        <div className="bento-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Multi-Speaker Mode
            </span>
            <h3 className="mt-2 text-sm font-bold">Start Live Session Room</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Continuous bilingual subtitles, live ASR term fixes with undo, Kana/homophone search, and AI Fishbone meeting notes.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartLiveRoom}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 transition cursor-pointer"
          >
            Open Live Session Room
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Recent Utterance Bento Strip */}
      {history.length > 0 && (
        <div className="bento-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Recent Voice & Text Translations
            </h3>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Clear history
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/75 dark:border-white/8 bg-white/50 dark:bg-slate-900/40 p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                  <span>{item.direction === 'en-to-ja' ? 'EN → 日本語' : '日本語 → EN'}</span>
                  {item.latencyMs ? <span>{item.latencyMs}ms</span> : null}
                </div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  {item.english}
                </p>
                <p className="text-xs font-jp text-indigo-600 dark:text-indigo-300">
                  <FuriganaText
                    text={item.japanese}
                    furigana={item.furigana}
                    showFurigana={showFurigana}
                  />
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
