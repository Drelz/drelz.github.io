import { PlaybackEngine } from './playbackEngine';

// Single engine for the page lifetime (no StrictMode double-mounting).
export const engine = new PlaybackEngine();
