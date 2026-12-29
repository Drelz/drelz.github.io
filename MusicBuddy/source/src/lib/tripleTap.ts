export const TRIPLE_TAP_WINDOW_MS = 1000;

/** Returns timestamps of recent taps, including `now`, within the rolling window. */
export function recordTap(
  recentTaps: readonly number[],
  now: number,
  windowMs = TRIPLE_TAP_WINDOW_MS,
): number[] {
  const taps = recentTaps.filter((at) => at <= now && now - at <= windowMs);
  taps.push(now);
  return taps;
}

export function isTripleTap(recentTaps: readonly number[]): boolean {
  return recentTaps.length >= 3;
}
