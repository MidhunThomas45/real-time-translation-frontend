export type JapaneseRegister = 'polite' | 'keigo' | 'casual' | 'literal' | 'natural';

export interface JapaneseOptions {
  register_style: JapaneseRegister;
  include_romaji: boolean;
  include_furigana: boolean;
  auto_bidirectional_ja_en: boolean;
  domain_context: string;
}

export interface JapaneseMetadata {
  romaji?: string | null;
  furigana?: string | null;
  detected_politeness?: string | null;
  subject_inferred?: string | null;
  key_terms?: Array<Record<string, string>>;
}

export interface LineFix {
  ask?: boolean | null;
  from: string;
  off?: boolean | null;
  to: string;
  user?: boolean | null;
}

export interface TranscriptLine {
  id: string;
  speaker: 'them' | 'me' | string;
  src: string;
  shown: string;
  srcLang: string;
  dst?: string | null;
  dstLang: string;
  t: number;
  via?: 'system' | 'room' | 'mic' | 'upload' | string | null;
  voice?: number | null;
  fixes?: LineFix[] | null;
  jaMeta?: JapaneseMetadata | null;
}

export interface FishboneBranch {
  label: string;
  detail: string;
  support: number;
  t?: number | null;
}

export interface Fishbone {
  question: string;
  branches: FishboneBranch[];
}

export interface NoteTopic {
  title: string;
  summary: string;
  start: number;
  points: string[];
  pointTimes?: Array<number | null> | null;
  fishbone?: Fishbone | null;
}

export interface NoteItem {
  text: string;
  owner?: string | null;
  support: number;
  t?: number | null;
}

export interface NoteTerm {
  name: string;
  heard: string[];
  note: string;
  reading?: string | null;
  translation?: string | null;
}

export interface MeetingNotes {
  title?: string | null;
  summary: string;
  covered: number;
  final: boolean;
  topics: NoteTopic[];
  conclusions: NoteItem[];
  todos: NoteItem[];
  terms: NoteTerm[];
  updatedAt?: string | null;
}

export interface VoiceGuess {
  name: string;
  evidence: string;
}

export interface SessionRecord {
  id: string;
  title: string;
  renamed?: boolean | null;
  startedAt: string;
  endedAt?: string | null;
  hasAudio: boolean;
  room?: boolean | null;
  importing?: boolean | null;
  sourceFile?: string | null;
  sourceLang: string;
  targetLang: string;
  notesLang: string;
  primaryLangs: string[];
  ttsVoice: string;
  ttsStyle?: string | null;
  japaneseOptions: JapaneseOptions;
  lines: TranscriptLine[];
  notes?: MeetingNotes | null;
  voiceNames: Record<string, string>;
  voiceGuesses: Record<string, VoiceGuess>;
}

export interface LanguageInfo {
  code: string;
  bcp47: string;
  name: string;
  nativeName: string;
  primary: boolean;
  defaultVoiceFemale: string;
  defaultVoiceMale: string;
  nativeVoices?: string[];
  fallbackEdgeVoice?: string;
  supportsRegisters?: string[];
}

export interface LanguagesCatalogResponse {
  primaryPair: string[];
  defaultSourceLang: string;
  defaultTargetLang: string;
  count: number;
  languages: LanguageInfo[];
}

export interface HealthResponse {
  status: 'ok' | 'degraded' | string;
  app: string;
  primaryLanguages: string[];
  defaultTargetLang: string;
  database: {
    ok: boolean;
    mode?: string;
    db?: string;
    detail?: string;
  };
}

export interface AICheckResponse {
  ok: boolean;
  database: {
    ok: boolean;
    mode?: string;
    db?: string;
  };
  gemini: {
    ok: boolean;
    model?: string;
    sample?: string;
    latencyMs?: number;
    error?: string;
  };
  primaryLanguages: string[];
}

export interface TranslateTextRequest {
  text: string;
  sourceLang?: string;
  targetLang?: string;
  partial?: boolean;
  sessionId?: string | null;
  speaker?: string;
  japaneseOptions?: JapaneseOptions;
}

export interface TranslateTextResponse {
  sourceText: string;
  shownText: string;
  translatedText: string;
  detectedSourceLang: string;
  targetLang: string;
  partial: boolean;
  fixes: LineFix[];
  jaMeta?: JapaneseMetadata | null;
  latencyMs: number;
  cached: boolean;
}

export interface BatchTranslateItem {
  id?: string;
  text: string;
  sourceLang?: string;
}

export interface BatchTranslateResponse {
  count: number;
  results: Array<{
    id?: string;
    sourceText: string;
    translatedText: string;
    detectedSourceLang: string;
    targetLang: string;
    jaMeta?: JapaneseMetadata | null;
  }>;
}

export interface TtsSynthesisPayload {
  voice: string;
  fallbackVoiceUsed?: string;
  style?: string;
  model: string;
  mimeType: string;
  audioBase64: string;
  byteLength: number;
  latencyMs: number;
  provider: string;
}

export interface SpeakInterpretRequest {
  text: string;
  sourceLang?: string;
  targetLang?: string;
  sessionId?: string | null;
  voice?: string | null;
  voiceGender?: 'female' | 'male';
  voiceStyle?: string | null;
  highQualityTts?: boolean;
  japaneseOptions?: JapaneseOptions;
  synthesizeAudio?: boolean;
}

export interface SpeakInterpretResponse {
  translation: TranslateTextResponse;
  line?: TranscriptLine | null;
  tts?: TtsSynthesisPayload | null;
}

export interface AudioTranslateResponse {
  isSilence?: boolean;
  transcript?: string;
  translatedText?: string;
  detectedSourceLang?: string;
  targetLang?: string;
  fixes?: LineFix[];
  jaMeta?: JapaneseMetadata | null;
  latencyMs?: number;
  line?: TranscriptLine | null;
  tts?: TtsSynthesisPayload | null;
}

export interface SessionCreateRequest {
  title?: string;
  sourceLang?: string;
  targetLang?: string;
  notesLang?: string;
  room?: boolean;
  primaryLangs?: string[];
  ttsVoice?: string;
  ttsStyle?: string | null;
  japaneseOptions?: JapaneseOptions;
}

export interface SessionUpdateRequest {
  title?: string;
  sourceLang?: string;
  targetLang?: string;
  notesLang?: string;
  ttsVoice?: string;
  ttsStyle?: string | null;
  japaneseOptions?: JapaneseOptions;
  voiceNames?: Record<string, string>;
}

export interface AddUtteranceRequest {
  text: string;
  sourceLang?: string;
  targetLang?: string;
  speaker?: 'them' | 'me' | string;
  via?: string;
  voice?: number;
  t?: number;
  autoTranslate?: boolean;
  detectFixes?: boolean;
}

export interface ApplyFixRequest {
  lineId?: string | null;
  from: string;
  to: string;
  action: 'apply' | 'confirm' | 'reject';
  applyAll?: boolean;
  retranslate?: boolean;
}

export interface ApplyFixResponse {
  sessionId: string;
  modifiedCount: number;
  lines: TranscriptLine[];
}

export interface TranscriptSearchMatch {
  lineId: string;
  t: number;
  speaker: string;
  shown: string;
  dst?: string | null;
  srcLang: string;
  dstLang: string;
  matchedFields: string[];
}

export interface TranscriptSearchResponse {
  sessionId: string;
  query: string;
  expandedTerms: string[];
  count: number;
  matches: TranscriptSearchMatch[];
}

export interface VoiceItem {
  id: string;
  displayName: string;
  gender?: 'female' | 'male' | 'neutral' | string | null;
  persona?: string | null;
  description?: string | null;
  accent?: string | null;
  languageCode?: string | null;
  recommendedFor?: string[];
  type: 'prebuilt' | 'prompted' | 'replicated' | string;
}

export interface VoicesListResponse {
  defaultVoice: string;
  ttsModels: string[];
  featuredCount: number;
  featuredVoices: VoiceItem[];
  catalogCount: number;
  catalogVoices: VoiceItem[];
}

export interface VoicePreviewRequest {
  voice: string;
  language?: string;
  text?: string;
  style?: string;
  highQuality?: boolean;
}

export interface VoicePreviewResponse extends TtsSynthesisPayload {
  sampleText: string;
  language: string;
}

export interface VoiceDesignCreateRequest {
  displayName: string;
  prompt: string;
  gender: 'female' | 'male' | 'neutral';
  languageCode: string;
  store?: boolean;
}

export interface VoiceDesignCreateResponse {
  id: string;
  displayName: string;
  type: string;
  gender: string;
  languageCode: string;
  sampleAudio?: {
    mimeType: string;
    audioBase64: string;
  } | null;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  sourceLang: string;
  targetLang: string;
  translation: string;
  reading?: string | null;
  heard: string[];
  note: string;
  sessionId?: string | null;
  priority: number;
  createdAt: string;
}

export interface GlossaryCreateRequest {
  term: string;
  sourceLang: string;
  targetLang: string;
  translation: string;
  reading?: string | null;
  heard: string[];
  note?: string;
  sessionId?: string | null;
  priority?: number;
}

export interface ShareCreateRequest {
  scope: 'notes' | 'full';
  days: 7 | 30 | 365;
  password?: string;
}

export interface ShareCreatedResponse {
  id: string;
  sessionId: string;
  scope: 'notes' | 'full';
  url: string;
  manageToken: string;
  passwordProtected: boolean;
  expiresAt: string;
}

export interface ShareReadResponse {
  status: 'ok' | 'password_required' | 'wrong_password' | 'not_found' | 'expired' | 'locked';
  id: string;
  scope: 'notes' | 'full';
  expiresAt?: string;
  views?: number;
  record?: SessionRecord;
}

export interface SessionSummary {
  id: string;
  title: string;
  startedAt: string;
  endedAt?: string | null;
  sourceLang: string;
  targetLang: string;
  primaryLangs: string[];
  lineCount: number;
  hasNotes: boolean;
  summaryPreview?: string;
}

export type ExportFormat = 'cicada' | 'markdown' | 'srt' | 'vtt';

export interface UserPublic {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'user';
  isActive: boolean;
  preferredLanguage: string;
  createdAt: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserPublic;
}

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  preferredLanguage?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface PlatformSettings {
  defaultLanguage: string;
  defaultVoice: string;
  defaultRegister: JapaneseRegister;
  allowGuestJoin: boolean;
  autoNotesInterval: number;
  announcementBanner: string;
}

export interface AdminOverviewResponse {
  metrics: {
    totalUsers: number;
    adminUsers: number;
    totalMeetings: number;
    activeLiveRooms: number;
    liveParticipants: number;
    totalSessions: number;
    totalGlossaryTerms: number;
    totalTranslations: number;
    totalShares: number;
    avgLatencyMs: number;
  };
  system: {
    appName: string;
    env: string;
    database: {
      ok: boolean;
      backend?: string;
      database?: string;
      url?: string;
    };
    models: {
      fastModel: string;
      audioModel: string;
      ttsModel: string;
      ttsHqModel: string;
    };
  };
  platformSettings: PlatformSettings;
}

export interface TranslationLogEntry {
  sessionId?: string | null;
  sourceText: string;
  translatedText: string;
  detectedSourceLang: string;
  targetLang: string;
  latencyMs: number;
  createdAt: string;
}
