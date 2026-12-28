import { describe, expect, it } from 'vitest';
import {
  computeRemainingMs,
  findTargetIndex,
  type PlaybackStateLike,
  type PlaybackTarget,
} from './playbackMath';

const TRACK_URI = 'spotify:track:1111111111111111111111';
const TRACK2_URI = 'spotify:track:2222222222222222222222';
const TRACK3_URI = 'spotify:track:3333333333333333333333';
const ALBUM_URI = 'spotify:album:AAAAAAAAAAAAAAAAAAAAAA';

const trackTarget: PlaybackTarget = {
  uri: TRACK_URI,
  kind: 'track',
  title: 'Song One',
  subtitle: 'Artist A',
  tracks: [{ uri: TRACK_URI, name: 'Song One', durationMs: 200_000, artists: ['Artist A'] }],
};

const albumTarget: PlaybackTarget = {
  uri: ALBUM_URI,
  kind: 'album',
  title: 'Great Album',
  subtitle: 'Artist A',
  tracks: [
    { uri: TRACK_URI, name: 'Song One', durationMs: 200_000, artists: ['Artist A'] },
    { uri: TRACK2_URI, name: 'Song Two', durationMs: 180_000, artists: ['Artist A'] },
    { uri: TRACK3_URI, name: 'Song Three', durationMs: 150_000, artists: ['Artist A'] },
  ],
};

function makeState(
  uri: string,
  name: string,
  durationMs: number,
  position: number,
  contextUri: string | null = null,
  paused = false,
): PlaybackStateLike {
  return {
    paused,
    position,
    duration: durationMs,
    context: { uri: contextUri },
    track_window: {
      current_track: {
        uri,
        name,
        duration_ms: durationMs,
        artists: [{ name: 'Artist A' }],
        album: { name: 'Great Album' },
      },
    },
  };
}

describe('findTargetIndex', () => {
  it('matches a single track by URI', () => {
    expect(findTargetIndex(makeState(TRACK_URI, 'Other Name', 200_000, 1000), trackTarget)).toBe(0);
  });

  it('matches relinked tracks by normalized name and close duration', () => {
    const relinked = makeState('spotify:track:9999999999999999999999', "Song One!", 201_500, 1000);
    expect(findTargetIndex(relinked, trackTarget)).toBe(0);
  });

  it('rejects a name match when duration differs by more than 2 seconds', () => {
    const wrongDuration = makeState('spotify:track:9999999999999999999999', 'Song One', 210_000, 1000);
    expect(findTargetIndex(wrongDuration, trackTarget)).toBe(-1);
  });

  it('matches by name when state duration is missing', () => {
    const noDuration = makeState('spotify:track:9999999999999999999999', 'Song One', 0, 0);
    expect(findTargetIndex(noDuration, trackTarget)).toBe(0);
  });

  it('requires the album context for album targets when present', () => {
    expect(findTargetIndex(makeState(TRACK2_URI, 'Song Two', 180_000, 500, ALBUM_URI), albumTarget)).toBe(1);
    expect(findTargetIndex(makeState(TRACK2_URI, 'Song Two', 180_000, 500, 'spotify:album:OTHER'), albumTarget)).toBe(-1);
    expect(findTargetIndex(makeState(TRACK2_URI, 'Song Two', 180_000, 500, null), albumTarget)).toBe(1);
  });

  it('rejects a different album when context is missing and matching by name', () => {
    const state = makeState('spotify:track:9999999999999999999999', 'Song Two', 180_000, 500, null);
    state.track_window.current_track.album = { name: 'Some Compilation' };
    expect(findTargetIndex(state, albumTarget)).toBe(-1);
  });
});

describe('computeRemainingMs', () => {
  it('returns the remaining time of a single track', () => {
    const state = makeState(TRACK_URI, 'Song One', 200_000, 30_000, null, true);
    expect(computeRemainingMs(state, trackTarget, 0)).toBe(170_000);
  });

  it('sums the remaining tracks of an album', () => {
    const state = makeState(TRACK2_URI, 'Song Two', 180_000, 40_000, ALBUM_URI);
    // 140 s left in track 2 + 150 s for track 3
    expect(computeRemainingMs(state, albumTarget, 1)).toBe(290_000);
  });

  it('clamps positions past the track duration and never goes negative', () => {
    const state = makeState(TRACK3_URI, 'Song Three', 150_000, 160_000, ALBUM_URI);
    expect(computeRemainingMs(state, albumTarget, 2)).toBe(0);
  });

  it('falls back to planned duration when state duration is missing', () => {
    const state = makeState(TRACK_URI, 'Song One', 0, 25_000);
    expect(computeRemainingMs(state, trackTarget, 0)).toBe(175_000);
  });
});
