# Cicada Studio — English ↔ Japanese Real-Time Voice Translation Frontend

A **Minimalist Glassmorphism & Bento Box** React + TypeScript + Vite frontend engineered for the **Cicada Real-Time Multilingual Translation & Interpreting Backend** (`FastAPI + MongoDB + Google Gemini`).

## Design & UX Highlights

- **High-Contrast Minimalism (`Light` & `Dark` Modes)**:
  - **Crisp White Mode** (default) for outdoor/travel readability.
  - **Deep Obsidian Dark Mode** for low-light meetings and evening use.
- **Dual-Card Bento Split-Screen (`English` ⇄ `日本語`)**:
  - Dedicated English and Japanese Bento cards with native `<ruby>` **Kanji Furigana** (`会議[かいぎ]`), **Hepburn Romaji**, inferred omitted-subject pills (`主語補完`), and politeness register switching (`Polite 丁寧`, `Business Keigo 敬語`, `Casual 日常`, `Literal 直訳`).
- **Centered Voice Trigger & Smooth 60fps Aurora Audio Waves**:
  - Real-time HTML5 `<canvas>` multi-ribbon Aurora wave visualizer driven by WebAudio 16kHz PCM16 capture and frequency spectrum analysis, paired with automatic Gemini Neural TTS playback.
- **Full Cicada Session & Meeting Suite**:
  - Live WebSocket rooms (`/ws/sessions/:id` & `/ws/translate`), continuous audio chunk streaming, Hold-to-Talk simultaneous interpreting, inline ASR corrections with batch Glossary learning & Undo, Kana/Romaji/homophone search, structured AI Meeting Notes with **Fishbone Diagrams**, SRT/VTT/Markdown/JSON exports, and PBKDF2 password-protected Share Links (`/s/:shareId`).

## Project Structure

```text
src/
├── components/
│   ├── common/        # AuroraWaveVisualizer, CenteredVoiceTrigger, FuriganaText, RegisterSelector
│   ├── layout/        # Minimalist Glassmorphic AppShell & Live Gemini/MongoDB Diagnostics Modal
│   └── session/       # NotesPanel (with Fishbone Diagrams), FixModal, ShareExportModal
├── hooks/             # useAudioRecorder (16kHz PCM16 + spectrum), useSessionSocket, useTranslateSocket
├── lib/               # Typed HTTP/SSE client, WebAudio PCM16/WAV encoder, Furigana parser
├── pages/             # BentoVoiceStudioPage, LiveSessionPage, SessionsDashboardPage, VoicesStudioPage, GlossaryPage, SharedSessionViewPage
├── services/          # Clean domain API services (health, translate, session, voice, glossary, share)
├── store/             # Persisted Zustand workspace & theme store
└── types/             # End-to-end TypeScript contracts matching FastAPI Pydantic schemas
```

## Quick Start

1. Start the FastAPI backend on `http://localhost:8000` (in `../real-time-translation`).
2. Install dependencies and start the Vite dev server:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` — Vite proxies `/api` and `/ws` directly to `http://localhost:8000`.
