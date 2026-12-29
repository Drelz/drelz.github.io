export type BufferMode = 'start' | 'end';

export const DEFAULT_GRACE_SECONDS = 30;
export const MAX_GRACE_SECONDS = 300;
export const DEFAULT_GRACE_MS = DEFAULT_GRACE_SECONDS * 1000;

export function clampGraceSeconds(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_GRACE_SECONDS;
  return Math.max(0, Math.min(MAX_GRACE_SECONDS, Math.round(value)));
}

export interface BufferStatus {
  /** Whether a new card may be queued right now. */
  accepting: boolean;
  /** Milliseconds until the queue window opens; 0 when accepting or unknown. */
  waitMs: number;
}

/**
 * Start buffer: cards can be queued after the first grace period of the current song.
 * End buffer: cards can be queued once the last grace period of the current song begins.
 * Times refer to the currently playing track, including tracks inside an album.
 */
export function computeBufferStatus(
  mode: BufferMode,
  positionMs: number,
  durationMs: number,
  graceMs: number = DEFAULT_GRACE_MS,
): BufferStatus {
  if (graceMs <= 0) {
    // A zero grace timer disables the restriction entirely.
    return { accepting: true, waitMs: 0 };
  }

  const elapsed = Math.max(0, positionMs);
  const remaining = Math.max(0, durationMs - positionMs);

  if (mode === 'start') {
    const waitMs = Math.max(0, graceMs - elapsed);
    return { accepting: waitMs === 0, waitMs };
  }

  if (durationMs <= 0) {
    // Unknown track length: don't allow queueing until the player reports a duration.
    return { accepting: false, waitMs: 0 };
  }
  const waitMs = Math.max(0, remaining - graceMs);
  return { accepting: waitMs === 0, waitMs };
}
