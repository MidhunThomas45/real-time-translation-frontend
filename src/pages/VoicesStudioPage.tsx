import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Play, Sparkles, Trash2, Volume2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { AuroraWaveVisualizer } from '@/components/common/AuroraWaveVisualizer';
import { playBase64Audio } from '@/lib/audio';
import { cn } from '@/lib/cn';
import { voiceService } from '@/services/voiceService';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { VoiceItem } from '@/types/api';

export function VoicesStudioPage() {
  const queryClient = useQueryClient();
  const { ttsVoice, setTtsVoice, ttsStyle, setTtsStyle } = useWorkspaceStore();

  const [langFilter, setLangFilter] = useState<'all' | 'ja' | 'en'>('all');
  const [sampleText, setSampleText] = useState('');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  // Custom Voice Design Form
  const [designName, setDesignName] = useState('');
  const [designGender, setDesignGender] = useState<'female' | 'male' | 'neutral'>('female');
  const [designLang, setDesignLang] = useState<'ja-JP' | 'en-US'>('ja-JP');
  const [designPrompt, setDesignPrompt] = useState(
    'Calm, articulate Tokyo business interpreter in her early 30s with crisp pronunciation and warm hospitality.',
  );

  const { data, isLoading } = useQuery({
    queryKey: ['voices', langFilter],
    queryFn: () =>
      voiceService.listVoices({
        language: langFilter === 'all' ? undefined : langFilter,
        includeCatalog: true,
      }),
  });

  const designMut = useMutation({
    mutationFn: voiceService.designVoice,
    onSuccess: async (created) => {
      queryClient.invalidateQueries({ queryKey: ['voices'] });
      if (created.id) setTtsVoice(created.id);
      setDesignName('');
      toast.success(`Created custom Gemini persona "${created.displayName}"`);
      if (created.sampleAudio?.audioBase64) {
        setPlayingVoiceId(created.id);
        await playBase64Audio(created.sampleAudio.audioBase64, created.sampleAudio.mimeType).catch(() => undefined);
        setPlayingVoiceId(null);
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Voice Design failed'),
  });

  const handleAudition = async (voice: VoiceItem) => {
    setPlayingVoiceId(voice.id);
    try {
      const lang = voice.languageCode?.toLowerCase().startsWith('en') ? 'en' : 'ja';
      const res = await voiceService.previewVoice({
        voice: voice.id,
        language: langFilter === 'all' ? lang : langFilter,
        text: sampleText.trim() || undefined,
        style: ttsStyle || 'polite, natural, and clear',
      });
      if (res.audioBase64) {
        await playBase64Audio(res.audioBase64, res.mimeType);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Preview failed');
    } finally {
      setPlayingVoiceId(null);
    }
  };

  const featured = data?.featuredVoices || [];
  const catalog = data?.catalogVoices || [];

  return (
    <div className="space-y-6 pb-10">
      {/* Top Bento Banner with Live Aurora Playback Wave */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bento-card rounded-3xl p-6 lg:col-span-2 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                Gemini 3.8 Neural TTS
              </span>
              <h1 className="mt-2 text-xl font-bold tracking-tight">
                Bilingual Interpreter Voices & Voice Design
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Audition native Japanese & English voices or sculpt a custom vocal persona from natural language.
              </p>
            </div>

            <div className="inline-flex rounded-full p-1 glass-pill text-xs">
              {(['all', 'ja', 'en'] as const).map((lf) => (
                <button
                  key={lf}
                  type="button"
                  onClick={() => setLangFilter(lf)}
                  className={cn(
                    'rounded-full px-3 py-1 font-semibold transition cursor-pointer',
                    langFilter === lf
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-500',
                  )}
                >
                  {lf === 'all' ? 'All' : lf === 'ja' ? '日本語' : 'English'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder="Custom audition phrase (optional, EN or 日本語)…"
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2 text-xs font-jp focus:outline-none"
            />
            <input
              value={ttsStyle}
              onChange={(e) => setTtsStyle(e.target.value)}
              placeholder="Delivery style (e.g. polite, calm executive)…"
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2 text-xs focus:outline-none"
            />
          </div>

          <AuroraWaveVisualizer
            active={false}
            speaking={Boolean(playingVoiceId)}
            height={54}
            className="mt-2"
          />
        </div>

        {/* Custom Gemini Voice Design Bento Card */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!designName.trim() || designPrompt.trim().length < 10) return;
            designMut.mutate({
              displayName: designName.trim(),
              gender: designGender,
              languageCode: designLang,
              prompt: designPrompt.trim(),
              store: true,
            });
          }}
          className="bento-card rounded-3xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-bold">Gemini Voice Design</h2>
          </div>

          <input
            required
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            placeholder="Persona name (e.g. Kyoto Concierge)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={designLang}
              onChange={(e) => setDesignLang(e.target.value as 'ja-JP' | 'en-US')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            >
              <option value="ja-JP">日本語 (ja-JP)</option>
              <option value="en-US">English (en-US)</option>
            </select>
            <select
              value={designGender}
              onChange={(e) => setDesignGender(e.target.value as 'female' | 'male' | 'neutral')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="neutral">Neutral</option>
            </select>
          </div>

          <textarea
            required
            minLength={10}
            rows={3}
            value={designPrompt}
            onChange={(e) => setDesignPrompt(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs resize-none"
          />

          <button
            type="submit"
            disabled={designMut.isPending}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {designMut.isPending ? 'Designing Voice…' : 'Create Custom Voice'}
          </button>
        </form>
      </div>

      {/* Curated Featured Voices Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Featured EN ↔ JP Interpreter Voices ({featured.length})
        </h2>

        {isLoading ? (
          <div className="bento-card rounded-3xl p-8 text-center text-sm text-slate-500">
            Loading Gemini voice library…
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featured.map((v) => {
              const selected = ttsVoice === v.id;
              const isPlaying = playingVoiceId === v.id;
              return (
                <div
                  key={v.id}
                  className={cn(
                    'bento-card rounded-3xl p-4 flex flex-col justify-between gap-3 transition',
                    selected && 'ring-2 ring-indigo-500',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">{v.displayName}</h3>
                      <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {v.gender || 'voice'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {v.persona || v.description || 'Multilingual neural interpreter'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/6">
                    <button
                      type="button"
                      onClick={() => handleAudition(v)}
                      disabled={Boolean(playingVoiceId)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
                    >
                      {isPlaying ? (
                        <Volume2 className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {isPlaying ? 'Playing…' : 'Preview'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTtsVoice(v.id);
                        toast.success(`Active interpreter voice set to ${v.displayName}`);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                        selected
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
                      )}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {selected ? 'Active' : 'Use Voice'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Extended Catalog & Custom Designed Voices */}
      {catalog.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Extended Catalog & Custom Designed Voices ({catalog.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalog.slice(0, 18).map((v) => {
              const selected = ttsVoice === v.id;
              const isCustom = v.id.startsWith('voice_') || v.type === 'prompted';
              return (
                <div key={v.id} className="bento-card rounded-2xl p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold truncate">{v.displayName}</span>
                      {isCustom && (
                        <span className="rounded-md bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-600 dark:text-purple-300">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {v.languageCode || 'Multilingual'} · {v.gender || v.type}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAudition(v)}
                      className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Preview"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTtsVoice(v.id)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer',
                        selected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800',
                      )}
                    >
                      {selected ? 'Active' : 'Select'}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={async () => {
                          await voiceService.deleteVoice(v.id);
                          queryClient.invalidateQueries({ queryKey: ['voices'] });
                          toast.success('Deleted custom voice');
                        }}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
