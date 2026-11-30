import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { JapaneseOptions, JapaneseRegister } from '@/types/api';

export type ThemeMode = 'light' | 'dark';

export interface SavedShareMeta {
  id: string;
  sessionId: string;
  scope: 'notes' | 'full';
  manageToken: string;
  expiresAt: string;
  passwordProtected: boolean;
}

interface WorkspaceState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  /** Single unified user language: language the user speaks AND wants to hear */
  myLanguage: string;
  sourceLang: string;
  targetLang: string;
  ttsVoice: string;
  ttsStyle: string;
  autoSpeak: boolean;
  highQualityTts: boolean;
  showRomaji: boolean;
  showFurigana: boolean;
  japaneseOptions: JapaneseOptions;
  savedShares: SavedShareMeta[];

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMyLanguage: (lang: string) => void;
  setLanguages: (sourceLang: string, targetLang: string) => void;
  swapLanguages: () => void;
  setTtsVoice: (voice: string) => void;
  setTtsStyle: (style: string) => void;
  setAutoSpeak: (enabled: boolean) => void;
  setHighQualityTts: (enabled: boolean) => void;
  setShowRomaji: (show: boolean) => void;
  setShowFurigana: (show: boolean) => void;
  setRegisterStyle: (register: JapaneseRegister) => void;
  updateJapaneseOptions: (patch: Partial<JapaneseOptions>) => void;
  addSavedShare: (share: SavedShareMeta) => void;
  removeSavedShare: (shareId: string) => void;
}

function applyThemeClass(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      theme: 'dark', // Sleek desktop native look with 1-click crisp Light Mode toggle
      sidebarCollapsed: false,
      myLanguage: 'en',
      sourceLang: 'auto',
      targetLang: 'ja',
      ttsVoice: 'Kore',
      ttsStyle: 'polite, natural, and clear',
      autoSpeak: true,
      highQualityTts: false,
      showRomaji: true,
      showFurigana: true,
      japaneseOptions: {
        register_style: 'polite',
        include_romaji: true,
        include_furigana: true,
        auto_bidirectional_ja_en: true,
        domain_context: 'general',
      },
      savedShares: [],

      setTheme: (theme) => {
        applyThemeClass(theme);
        set({ theme });
      },

      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light';
        applyThemeClass(next);
        set({ theme: next });
      },

      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

      setMyLanguage: (myLanguage) => set({ myLanguage }),

      setLanguages: (sourceLang, targetLang) => set({ sourceLang, targetLang }),

      swapLanguages: () => {
        const { sourceLang, targetLang } = get();
        if (sourceLang === 'auto') {
          set({
            sourceLang: targetLang === 'ja' ? 'ja' : 'en',
            targetLang: targetLang === 'ja' ? 'en' : 'ja',
          });
        } else {
          set({ sourceLang: targetLang, targetLang: sourceLang });
        }
      },

      setTtsVoice: (ttsVoice) => set({ ttsVoice }),
      setTtsStyle: (ttsStyle) => set({ ttsStyle }),
      setAutoSpeak: (autoSpeak) => set({ autoSpeak }),
      setHighQualityTts: (highQualityTts) => set({ highQualityTts }),
      setShowRomaji: (showRomaji) =>
        set((s) => ({
          showRomaji,
          japaneseOptions: { ...s.japaneseOptions, include_romaji: showRomaji },
        })),
      setShowFurigana: (showFurigana) =>
        set((s) => ({
          showFurigana,
          japaneseOptions: { ...s.japaneseOptions, include_furigana: showFurigana },
        })),
      setRegisterStyle: (register_style) =>
        set((s) => ({
          japaneseOptions: { ...s.japaneseOptions, register_style },
        })),
      updateJapaneseOptions: (patch) =>
        set((s) => ({
          japaneseOptions: { ...s.japaneseOptions, ...patch },
        })),
      addSavedShare: (share) =>
        set((s) => ({
          savedShares: [share, ...s.savedShares.filter((x) => x.id !== share.id)],
        })),
      removeSavedShare: (shareId) =>
        set((s) => ({
          savedShares: s.savedShares.filter((x) => x.id !== shareId),
        })),
    }),
    {
      name: 'cicada-bilingual-workspace-v2',
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          applyThemeClass(state.theme);
        }
      },
    },
  ),
);
