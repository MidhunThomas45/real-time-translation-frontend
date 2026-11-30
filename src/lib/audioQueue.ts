import { playBase64Audio, stopActiveAudio } from './audio';

interface QueuedClip {
  id: string;
  speakerId: string;
  audioBase64: string;
  mimeType: string;
}

type QueueListener = (state: { playing: boolean; speakerId: string | null }) => void;

/**
 * Sequential AI Interpreter Audio Queue (Scheduler Pattern).
 * Ensures simultaneous interpretations from multiple meeting participants play cleanly
 * in order without overlapping voices, while notifying the UI to duck raw peer audio.
 */
class InterpreterAudioQueue {
  private queue: QueuedClip[] = [];
  private isPlaying = false;
  private listeners = new Set<QueueListener>();

  subscribe(listener: QueueListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(playing: boolean, speakerId: string | null) {
    for (const fn of this.listeners) {
      fn({ playing, speakerId });
    }
  }

  enqueue(clip: QueuedClip): void {
    if (!clip.audioBase64) return;
    // Cap backlog so live meetings never fall far behind real time
    if (this.queue.length >= 4) {
      this.queue.shift();
    }
    this.queue.push(clip);
    if (!this.isPlaying) {
      void this.drain();
    }
  }

  clear(): void {
    this.queue = [];
    stopActiveAudio();
    this.isPlaying = false;
    this.emit(false, null);
  }

  private async drain(): Promise<void> {
    if (this.isPlaying) return;
    this.isPlaying = true;
    while (this.queue.length > 0) {
      const next = this.queue.shift()!;
      this.emit(true, next.speakerId);
      try {
        await playBase64Audio(next.audioBase64, next.mimeType);
      } catch {
        // Ignore browser autoplay block or interrupted clip
      }
    }
    this.isPlaying = false;
    this.emit(false, null);
  }
}

export const interpreterAudioQueue = new InterpreterAudioQueue();
