export type Language = 'en' | 'da';

export interface Hints {
  /** Shown on the camera screen while waiting for a card. */
  focusCard: string;
  /** Shown while the 5-second countdown runs. */
  cardDetected: string;
  /** Shown while the 30-second grace timer blocks new cards. */
  newCardsIn: (seconds: number) => string;
  /** Fallback when the end-buffer wait cannot be counted down. */
  lastThirtySeconds: string;
}

/** Only the child-facing hint text is translated; setup/status UI stays in English. */
export const HINTS: Record<Language, Hints> = {
  en: {
    focusCard: 'Focus on a card to start the song',
    cardDetected: 'Card detected — get ready!',
    newCardsIn: (seconds: number) => `New cards in ${seconds}s`,
    lastThirtySeconds: 'New cards in the last 30 seconds',
  },
  da: {
    focusCard: 'Fokuser på et kort for at starte sangen',
    cardDetected: 'Kort fundet — gør dig klar!',
    newCardsIn: (seconds: number) => `Nye kort om ${seconds}s`,
    lastThirtySeconds: 'Nye kort i de sidste 30 sekunder',
  },
};
