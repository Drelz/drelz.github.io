import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaybackTarget } from './playbackMath';
import type { PlaybackEngine } from './playbackEngine';
import type { SpotifyPlaybackState } from './spotifySdkTypes';

// The engine uses window.setTimeout / clearTimeout (browser runtime).
(globalThis as { window?: unknown }).window = {
  setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args),
  clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
};

const startPlayback = vi.fn(async (_deviceId: string, _target: PlaybackTarget) => {});
const fetchTrackTarget = vi.fn(async (_id: string): Promise<PlaybackTarget> => trackA);

vi.mock('./auth', () => ({
  AuthExpiredError: class AuthExpiredError extends Error {},
  AuthRefreshError: class AuthRefreshError extends Error {},
  NETWORK_ERROR_MESSAGE: 'Network error',
  expireStoredSession: vi.fn(),
  getAccessToken: vi.fn(async () => 'token'),
}));

vi.mock('./spotifyApi', () => ({
  startPlayback: (deviceId: string, target: PlaybackTarget) => startPlayback(deviceId, target),
  fetchTrackTarget: (id: string) => fetchTrackTarget(id),
  fetchAlbumTarget: vi.fn(),
  describeApiError: () => 'API error',
}));

const listeners = new Map<string, ((value: unknown) => void)[]>();

vi.mock('./spotifySdk', () => ({
  loadSpotifySdk: vi.fn(async () => ({
    Player: class {
      constructor() {
        // Listeners are registered below via addListener.
      }
      addListener(event: string, cb: (value: unknown) => void) {
        listeners.set(event, [...(listeners.get(event) ?? []), cb]);
      }
      connect = vi.fn(async () => true);
      disconnect = vi.fn();
      activateElement = vi.fn(async () => {});
      pause = vi.fn(async () => {});
      resume = vi.fn(async () => {});
      getCurrentState = vi.fn(async () => currentState);
    },
  })),
}));

let currentState: SpotifyPlaybackState | null = null;

function makeTrack(id: string, name: string, durationMs: number): PlaybackTarget {
  return {
    uri: `spotify:track:${id}`,
    kind: 'track',
    title: name,
    subtitle: 'Artist',
    tracks: [{ uri: `spotify:track:${id}`, name, durationMs, artists: ['Artist'] }],
  };
}

const trackA = makeTrack('4uLU6hMCjMI75M1A2tKUQC', 'Song A', 180_000);
const trackB = makeTrack('1DFixLWuPvk3daFJTSNsFw', 'Song B', 180_000);
const trackC = makeTrack('3n3Ppam7vgaVa1iaRUc9Lp', 'Song C', 180_000);

const URL_A = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
const URL_B = 'https://open.spotify.com/track/1DFixLWuPvk3daFJTSNsFw';
const URL_C = 'https://open.spotify.com/track/3n3Ppam7vgaVa1iaRUc9Lp';

function stateFor(target: PlaybackTarget, position: number, paused = false): SpotifyPlaybackState {
  const track = target.tracks[0];
  return {
    paused,
    position,
    duration: track.durationMs,
    context: { uri: null },
    track_window: {
      current_track: {
        uri: track.uri,
        name: track.name,
        duration_ms: track.durationMs,
        artists: track.artists.map((name) => ({ name })),
      },
    },
  } as unknown as SpotifyPlaybackState;
}

function emit(event: string, value: unknown): void {
  for (const cb of listeners.get(event) ?? []) cb(value);
}

function tracksById(id: string): PlaybackTarget {
  if (id === '4uLU6hMCjMI75M1A2tKUQC') return trackA;
  if (id === '1DFixLWuPvk3daFJTSNsFw') return trackB;
  return trackC;
}

describe('PlaybackEngine grace timer and queue', () => {
  let engine: PlaybackEngine;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    listeners.clear();
    startPlayback.mockClear();
    fetchTrackTarget.mockImplementation(async (id: string) => tracksById(id));
    const { PlaybackEngine: Engine } = await import('./playbackEngine');
    engine = new Engine();
    await engine.initialize();
    emit('ready', { device_id: 'dev' });
  });

  afterEach(() => {
    engine.shutdown();
    vi.useRealTimers();
  });

  it('keeps one queued card, replaces it on a new scan, and plays it after the current song', async () => {
    engine.setBufferMode('start');

    await engine.handleCardText(URL_A);
    expect(startPlayback).toHaveBeenCalledTimes(1);
    expect(startPlayback).toHaveBeenLastCalledWith('dev', trackA);

    currentState = stateFor(trackA, 0);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(false);

    // Scanning during the first 30 seconds does nothing.
    await engine.handleCardText(URL_B);
    expect(startPlayback).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().queued).toBeNull();

    // Once 30 seconds have elapsed, one card can be queued without overtaking.
    await vi.advanceTimersByTimeAsync(30_000);
    currentState = stateFor(trackA, 30_000);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(true);

    await engine.handleCardText(URL_B);
    expect(startPlayback).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().queued?.title).toBe('Song B');

    // A second scan replaces the queued card instead of being ignored.
    expect(engine.canScanCard()).toBe(true);
    await engine.handleCardText(URL_C);
    expect(startPlayback).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().queued?.title).toBe('Song C');

    // When A ends, C starts automatically; B was replaced before it could play.
    currentState = stateFor(trackA, trackA.tracks[0].durationMs - 50, true);
    emit('player_state_changed', currentState);
    await vi.advanceTimersByTimeAsync(1000);
    expect(startPlayback).toHaveBeenCalledTimes(2);
    expect(startPlayback).toHaveBeenLastCalledWith('dev', trackC);
    expect(engine.getSnapshot().queued).toBeNull();
  });

  it('uses the configured grace duration', async () => {
    engine.setBufferSettings('start', 10);
    expect(engine.getSnapshot().bufferGraceSeconds).toBe(10);

    await engine.handleCardText(URL_A);
    currentState = stateFor(trackA, 0);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(false);

    await vi.advanceTimersByTimeAsync(9_000);
    currentState = stateFor(trackA, 9_000);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(false);

    await vi.advanceTimersByTimeAsync(1_000);
    currentState = stateFor(trackA, 10_000);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(true);
  });

  it('only opens the queue in the last 30 seconds in end mode', async () => {
    engine.setBufferMode('end');

    await engine.handleCardText(URL_A);
    currentState = stateFor(trackA, 0);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(false);

    await vi.advanceTimersByTimeAsync(140_000);
    currentState = stateFor(trackA, 140_000);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(false);

    await vi.advanceTimersByTimeAsync(10_000);
    currentState = stateFor(trackA, 150_000);
    emit('player_state_changed', currentState);
    expect(engine.canScanCard()).toBe(true);
    expect(engine.getSnapshot().bufferWaitMs).toBe(0);

    await engine.handleCardText(URL_B);
    expect(startPlayback).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().queued?.title).toBe('Song B');
  });
});
