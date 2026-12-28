import {
  AuthExpiredError,
  AuthRefreshError,
  NETWORK_ERROR_MESSAGE,
  expireStoredSession,
  getAccessToken,
} from './auth';
import type { PlaybackTarget } from './playbackMath';
import type { SpotifyImage } from './spotifySdkTypes';

const API_ROOT = 'https://api.spotify.com/';
const DEFAULT_TIMEOUT_MS = 12000;
const PLAY_TIMEOUT_MS = 8000;

export class SpotifyApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'SpotifyApiError';
    this.status = status;
  }
}

interface ApiTrack {
  uri: string;
  name: string;
  duration_ms: number;
  artists: { name: string }[];
}

interface ApiAlbum {
  id: string;
  name: string;
  uri: string;
  artists: { name: string }[];
  images: SpotifyImage[];
  tracks: {
    items: ApiTrack[];
    next: string | null;
  };
}

function resolveUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith('/')) return API_ROOT + pathOrUrl.replace(/^\/+/, '');
  if (!pathOrUrl.startsWith(API_ROOT)) {
    throw new SpotifyApiError(0, 'Unexpected Spotify API address.');
  }
  return pathOrUrl;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function rawFetch(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  if (init.signal) {
    if (init.signal.aborted) {
      window.clearTimeout(timer);
      throw new SpotifyApiError(0, 'Cancelled.');
    }
    init.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    return response;
  } catch {
    throw new SpotifyApiError(0, NETWORK_ERROR_MESSAGE);
  } finally {
    window.clearTimeout(timer);
  }
}

async function authorizedFetch(
  pathOrUrl: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const url = resolveUrl(pathOrUrl);
  let token = await getAccessToken();

  let response = await rawFetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } }, timeoutMs);

  if (response.status === 401) {
    token = await getAccessToken(true);
    response = await rawFetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } }, timeoutMs);
    if (response.status === 401) {
      expireStoredSession();
      throw new AuthExpiredError();
    }
  }

  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('Retry-After'));
    const waitMs = Math.min(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000, 3000);
    await sleep(waitMs);
    response = await rawFetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } }, timeoutMs);
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = (await response.json()) as { error?: { message?: string }; message?: string };
      detail = body?.error?.message ?? body?.message ?? '';
    } catch {
      // ignore non-JSON error bodies
    }
    throw new SpotifyApiError(response.status, detail || `Spotify API error ${response.status}.`);
  }

  return response;
}

function pickImage(images: SpotifyImage[] | undefined): string | undefined {
  if (!images?.length) return undefined;
  const sized = images.filter((image) => typeof image.width === 'number');
  const medium = sized.find((image) => (image.width ?? 0) >= 200 && (image.width ?? 0) <= 640);
  return medium?.url ?? sized.sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0]?.url ?? images[0]?.url;
}

function toPlannedTrack(track: ApiTrack) {
  return {
    uri: track.uri,
    name: track.name,
    durationMs: Math.max(0, Math.round(track.duration_ms || 0)),
    artists: (track.artists ?? []).map((artist) => artist.name),
  };
}

function mediaError(err: unknown, context: 'track' | 'album'): Error {
  if (err instanceof AuthExpiredError || err instanceof AuthRefreshError || err instanceof SpotifyApiError) {
    return err;
  }
  return new SpotifyApiError(0, `Could not load that ${context}. ${NETWORK_ERROR_MESSAGE}`);
}

export async function fetchTrackTarget(trackId: string): Promise<PlaybackTarget> {
  try {
    const response = await authorizedFetch(`/v1/tracks/${encodeURIComponent(trackId)}`);
    const track = (await response.json()) as ApiTrack & { album?: { name?: string; images?: SpotifyImage[] } };
    if (!track?.uri || !track?.name) throw new SpotifyApiError(404, 'Track not found.');
    const planned = toPlannedTrack(track);
    return {
      uri: track.uri,
      kind: 'track',
      title: track.name,
      subtitle: planned.artists.join(', '),
      imageUrl: pickImage(track.album?.images),
      tracks: [planned],
    };
  } catch (err) {
    throw mediaError(err, 'track');
  }
}

export async function fetchAlbumTarget(albumId: string): Promise<PlaybackTarget> {
  try {
    const response = await authorizedFetch(`/v1/albums/${encodeURIComponent(albumId)}`);
    const album = (await response.json()) as ApiAlbum;
    if (!album?.uri || !album?.name) throw new SpotifyApiError(404, 'Album not found.');

    const tracks = (album.tracks?.items ?? []).map(toPlannedTrack);
    const seen = new Set<string>();
    let next = album.tracks?.next ?? null;
    while (next && !seen.has(next) && next.startsWith(API_ROOT)) {
      seen.add(next);
      const pageResponse = await authorizedFetch(next);
      const page = (await pageResponse.json()) as { items: ApiTrack[]; next: string | null };
      tracks.push(...(page.items ?? []).map(toPlannedTrack));
      next = page.next ?? null;
    }

    return {
      uri: album.uri || `spotify:album:${album.id}`,
      kind: 'album',
      title: album.name,
      subtitle: (album.artists ?? []).map((artist) => artist.name).join(', '),
      imageUrl: pickImage(album.images),
      tracks,
    };
  } catch (err) {
    throw mediaError(err, 'album');
  }
}

export async function startPlayback(deviceId: string, target: PlaybackTarget): Promise<void> {
  const body =
    target.kind === 'track'
      ? JSON.stringify({ uris: [target.uri] })
      : JSON.stringify({ context_uri: target.uri });
  await authorizedFetch(
    `/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
    },
    PLAY_TIMEOUT_MS,
  );
}

export function describeApiError(err: unknown, context: 'load' | 'start'): string {
  if (err instanceof AuthExpiredError) return err.message;
  if (err instanceof AuthRefreshError) return err.message;
  if (err instanceof SpotifyApiError) {
    switch (err.status) {
      case 0:
        return NETWORK_ERROR_MESSAGE;
      case 404:
        return context === 'load'
          ? "Spotify couldn't find that song or album."
          : "Spotify couldn't find the player. Reload the page and try again.";
      case 403:
        return context === 'load'
          ? 'Spotify would not share that song or album. Make sure you are signed in with a Premium account.'
          : 'Spotify refused to start playback. A Premium account is required.';
      case 429:
        return 'Spotify is busy right now. Wait a moment and try again.';
      default:
        return context === 'load'
          ? `Could not load that card (error ${err.status}). Try scanning it again.`
          : `Spotify could not start playback (error ${err.status}). Try scanning the card again.`;
    }
  }
  return context === 'load'
    ? 'Could not load that card. Try scanning it again.'
    : 'Spotify could not start playback. Try scanning the card again.';
}
