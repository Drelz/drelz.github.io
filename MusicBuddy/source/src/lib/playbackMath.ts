export const STOP_LEAD_MS = 150;
export const END_PAUSE_WINDOW_MS = 350;
export const NATURAL_END_TOLERANCE_MS = 1500;
export const DURATION_TOLERANCE_MS = 2000;

export interface CardKindLike {
  kind: 'track' | 'album';
}

export interface PlannedTrack {
  uri: string;
  name: string;
  durationMs: number;
  artists: string[];
}

export interface PlaybackTarget extends CardKindLike {
  uri: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  tracks: PlannedTrack[];
}

export interface PlaybackTrackLike {
  uri: string;
  name: string;
  duration_ms: number;
  artists?: { name: string }[];
  album?: { uri?: string | null; name?: string | null };
}

export interface PlaybackStateLike {
  paused: boolean;
  position: number;
  duration: number;
  context: { uri: string | null } | null;
  track_window: { current_track: PlaybackTrackLike };
}

export function normalizeName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function findTargetIndex(state: PlaybackStateLike, target: PlaybackTarget): number {
  const current = state.track_window?.current_track;
  if (!current) return -1;

  const contextUri = state.context?.uri ?? null;
  if (target.kind === 'album' && contextUri !== null && contextUri !== target.uri) {
    return -1;
  }

  const byUri = target.tracks.findIndex((track) => track.uri === current.uri);
  if (byUri >= 0) return byUri;

  const stateDuration =
    typeof current.duration_ms === 'number' && current.duration_ms > 0
      ? current.duration_ms
      : null;

  const byName = target.tracks.findIndex((track) => {
    if (normalizeName(track.name) !== normalizeName(current.name ?? '')) return false;
    if (stateDuration === null) return true;
    return Math.abs(stateDuration - track.durationMs) <= DURATION_TOLERANCE_MS;
  });

  if (byName < 0) return -1;
  // With no context on an album, require the album to agree to avoid matching
  // a same-named track from a different release.
  if (target.kind === 'album' && contextUri === null) {
    const albumName = current.album?.name;
    if (albumName && normalizeName(albumName) !== normalizeName(target.title)) return -1;
  }
  return byName;
}

export function computeRemainingMs(
  state: PlaybackStateLike,
  target: PlaybackTarget,
  index: number,
): number {
  const current = target.tracks[index];
  if (!current) return 0;
  const stateDuration = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : 0;
  const currentDuration = stateDuration > 0 ? stateDuration : current.durationMs;
  const position = Number.isFinite(state.position) ? Math.max(0, state.position) : 0;
  let remaining = Math.max(0, currentDuration - position);
  for (let i = index + 1; i < target.tracks.length; i++) {
    remaining += Math.max(0, target.tracks[i].durationMs);
  }
  return Math.round(remaining);
}
