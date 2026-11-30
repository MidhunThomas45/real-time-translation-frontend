import type { JapaneseMetadata, JapaneseRegister, TtsSynthesisPayload } from './api';

export interface ParticipantPresence {
  participantId: string;
  userId?: string | null;
  displayName: string;
  /** Single unified participant language: both what they speak AND what they hear/read */
  language: string;
  speakingLang: string;
  listeningLang: string;
  ttsVoice: string;
  registerStyle: JapaneseRegister;
  autoTts: boolean;
  micMuted: boolean;
  camEnabled: boolean;
  screenSharing: boolean;
  isSpeaking: boolean;
  joinedAt: string;
}

export interface MeetingUtteranceItem {
  id: string;
  roomCode: string;
  speakerId: string;
  speakerName: string;
  speakingLang?: string;
  originalText: string;
  detectedLang: string;
  translatedText?: string;
  translations?: Record<string, string>;
  targetLang?: string;
  jaMeta?: JapaneseMetadata | null;
  tts?: TtsSynthesisPayload | null;
  createdAt: string;
}

export interface PartialCaptionEvent {
  speakerId: string;
  speakerName: string;
  speakingLang: string;
  text: string;
}

export interface MeetingRoom {
  id: string;
  roomCode: string;
  sessionId: string;
  title: string;
  hostUserId?: string | null;
  hostName: string;
  registerStyle: JapaneseRegister;
  active: boolean;
  createdAt: string;
  endedAt?: string | null;
  activeParticipants: ParticipantPresence[];
  utteranceCount: number;
  recentUtterances?: MeetingUtteranceItem[];
}

export interface MeetingCreatePayload {
  title?: string;
  hostName?: string;
  language?: string;
  registerStyle?: JapaneseRegister;
}

export interface MeetingJoinConfig {
  displayName: string;
  /** Single language selected by the user: speaks in this language & hears responses in this language */
  language: string;
  ttsVoice: string;
  registerStyle: JapaneseRegister;
  autoTts: boolean;
  initialMicMuted: boolean;
  initialCamEnabled: boolean;
}

export const MEETING_LANGUAGES: Array<{
  code: string;
  name: string;
  native: string;
  badge: string;
}> = [
  { code: 'en', name: 'English', native: 'English', badge: 'EN' },
  { code: 'ja', name: 'Japanese', native: '日本語', badge: 'JP' },
  { code: 'zh', name: 'Chinese (Simplified)', native: '简体中文', badge: 'ZH' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', native: '繁體中文', badge: 'TW' },
  { code: 'ko', name: 'Korean', native: '한국어', badge: 'KO' },
  { code: 'es', name: 'Spanish', native: 'Español', badge: 'ES' },
  { code: 'fr', name: 'French', native: 'Français', badge: 'FR' },
  { code: 'de', name: 'German', native: 'Deutsch', badge: 'DE' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', badge: 'HI' },
  { code: 'pt', name: 'Portuguese', native: 'Português', badge: 'PT' },
  { code: 'it', name: 'Italian', native: 'Italiano', badge: 'IT' },
  { code: 'ru', name: 'Russian', native: 'Русский', badge: 'RU' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', badge: 'VI' },
  { code: 'th', name: 'Thai', native: 'ไทย', badge: 'TH' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', badge: 'ID' },
  { code: 'ar', name: 'Arabic', native: 'العربية', badge: 'AR' },
];

export function formatLangDisplay(code?: string): string {
  if (!code) return 'English';
  const found = MEETING_LANGUAGES.find((l) => l.code.toLowerCase() === code.toLowerCase());
  return found ? `${found.name} (${found.native})` : code.toUpperCase();
}

export function formatLangShort(code?: string): string {
  if (!code) return 'EN';
  const found = MEETING_LANGUAGES.find((l) => l.code.toLowerCase() === code.toLowerCase());
  return found ? found.badge : code.toUpperCase();
}
