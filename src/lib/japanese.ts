export interface FuriganaSegment {
  text: string;
  reading?: string;
}

/**
 * Parses bracketed Japanese Furigana strings produced by Gemini (e.g. "来週[らいしゅう]の会議[かいぎ]を始[はじ]めましょう")
 * into discrete plain-text and <ruby> segments.
 */
export function parseFuriganaSegments(input: string): FuriganaSegment[] {
  if (!input || !input.includes('[')) {
    return [{ text: input }];
  }

  const segments: FuriganaSegment[] = [];
  // Match Kanji/Katakana/word cluster immediately followed by [reading]
  const pattern = /([\u4E00-\u9FFF\u3400-\u4DBF々ヶヵ]+)\[([^\]]+)\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index) });
    }
    segments.push({
      text: match[1],
      reading: match[2],
    });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text: input }];
}

export function formatTimecode(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LANGUAGE_LABELS: Record<string, { name: string; native: string; flag: string }> = {
  auto: { name: 'Auto Detect', native: '自動検出', flag: '✦' },
  ja: { name: 'Japanese', native: '日本語', flag: 'JP' },
  en: { name: 'English', native: 'English', flag: 'EN' },
  zh: { name: 'Chinese (Simplified)', native: '简体中文', flag: 'ZH' },
  'zh-TW': { name: 'Chinese (Traditional)', native: '繁體中文', flag: 'TW' },
  ko: { name: 'Korean', native: '한국어', flag: 'KO' },
  es: { name: 'Spanish', native: 'Español', flag: 'ES' },
  fr: { name: 'French', native: 'Français', flag: 'FR' },
  de: { name: 'German', native: 'Deutsch', flag: 'DE' },
  hi: { name: 'Hindi', native: 'हिन्दी', flag: 'HI' },
  pt: { name: 'Portuguese', native: 'Português', flag: 'PT' },
  it: { name: 'Italian', native: 'Italiano', flag: 'IT' },
  ru: { name: 'Russian', native: 'Русский', flag: 'RU' },
  vi: { name: 'Vietnamese', native: 'Tiếng Việt', flag: 'VI' },
  th: { name: 'Thai', native: 'ไทย', flag: 'TH' },
  id: { name: 'Indonesian', native: 'Bahasa Indonesia', flag: 'ID' },
  ar: { name: 'Arabic', native: 'العربية', flag: 'AR' },
};

export function getLanguageLabel(code?: string | null): string {
  if (!code) return 'Unknown';
  const entry = LANGUAGE_LABELS[code] || LANGUAGE_LABELS[code.toLowerCase()];
  return entry ? `${entry.name} (${entry.native})` : code.toUpperCase();
}

export function getShortLanguageBadge(code?: string | null): string {
  if (!code) return '—';
  if (code === 'auto') return 'AUTO';
  return code.toUpperCase();
}

export const REGISTER_DESCRIPTIONS: Record<
  string,
  { label: string; jpTag: string; description: string }
> = {
  polite: {
    label: 'Polite',
    jpTag: '丁寧語 (です・ます)',
    description: 'Standard professional & respectful Japanese/English',
  },
  keigo: {
    label: 'Business Keigo',
    jpTag: '敬語 (尊敬・謙譲)',
    description: 'Executive & client-facing honorific speech',
  },
  casual: {
    label: 'Casual',
    jpTag: '普通形・タメ口',
    description: 'Warm, conversational peer-to-peer tone',
  },
  literal: {
    label: 'Literal',
    jpTag: '直訳重視',
    description: 'Close structural fidelity to source phrasing',
  },
  natural: {
    label: 'Natural',
    jpTag: '自然表現',
    description: 'Idiomatic native phrasing adapted to speaker intent',
  },
};
