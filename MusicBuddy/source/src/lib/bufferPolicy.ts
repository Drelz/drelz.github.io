export type BufferMode = 'start' | 'end';

export const BUFFER_MS = 30_000;

export interface BufferStatus {
  /** Whether a new card may be queued right now. */
  accepting: boolean;
  /** Milliseconds until the queue window opens; 0 when accepting or unknown. */
  waitMs: number;
}

/**
 * Start buffer: cards can be queued after the first 30 seconds of the current song.
 * End buffer: cards can be queued once 30 seconds or less remain of the current song.
 * Times refer to the currently playing track, including tracks inside an album.
 */
export function computeBufferStatus(
  mode: BufferMode,
  positionMs: number,
  durationMs: number,
): BufferStatus {
  const elapsed = Math.max(0, positionMs);
  const remaining = Math.max(0, durationMs - positionMs);

  if (mode === 'start') {
    const waitMs = Math.max(0, BUFFER_MS - elapsed);
    return { accepting: waitMs === 0, waitMs };
  }

  if (durationMs <= 0) {
    // Unknown track length: don't allow queueing until the player reports a duration.
    return { accepting: false, waitMs: 0 };
  }
  const waitMs = Math.max(0, remaining - BUFFER_MS);
  return { accepting: waitMs === 0, waitMs };
}
