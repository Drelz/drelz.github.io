import { clampGraceSeconds, type BufferMode } from './bufferPolicy';
import type { FacingMode } from '../hooks/useQrScanner';
import type { Language } from './hints';

const LANGUAGE_KEY = 'musicbuddy:language';
const CAMERA_KEY = 'musicbuddy:camera';
const BUFFER_KEY = 'musicbuddy:buffer';
const GRACE_SECONDS_KEY = 'musicbuddy:graceSeconds';

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'en' || saved === 'da') return saved;
  } catch {
    // Storage may be unavailable in private mode.
  }
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('da')
    ? 'da'
    : 'en';
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Ignore storage errors.
  }
}

export function loadFacingMode(): FacingMode {
  try {
    const saved = localStorage.getItem(CAMERA_KEY);
    if (saved === 'user' || saved === 'environment') return saved;
  } catch {
    // Storage may be unavailable in private mode.
  }
  return 'environment';
}

export function saveFacingMode(facingMode: FacingMode): void {
  try {
    localStorage.setItem(CAMERA_KEY, facingMode);
  } catch {
    // Ignore storage errors.
  }
}

export function loadBufferMode(): BufferMode {
  try {
    const saved = localStorage.getItem(BUFFER_KEY);
    if (saved === 'start' || saved === 'end') return saved;
  } catch {
    // Storage may be unavailable in private mode.
  }
  return 'start';
}

export function saveBufferMode(mode: BufferMode): void {
  try {
    localStorage.setItem(BUFFER_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
}

export function loadGraceSeconds(): number {
  try {
    const saved = localStorage.getItem(GRACE_SECONDS_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed)) return clampGraceSeconds(parsed);
    }
  } catch {
    // Storage may be unavailable in private mode.
  }
  return clampGraceSeconds(Number.NaN);
}

export function saveGraceSeconds(seconds: number): void {
  try {
    localStorage.setItem(GRACE_SECONDS_KEY, String(clampGraceSeconds(seconds)));
  } catch {
    // Ignore storage errors.
  }
}
