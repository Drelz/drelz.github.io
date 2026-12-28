export type CardKind = 'track' | 'album';

export type CardParseResult =
  | { ok: true; kind: CardKind; id: string; uri: string }
  | { ok: false; reason: 'not-spotify' | 'unsupported' | 'invalid'; spotifyKind?: string };

const SPOTIFY_ID = /^[0-9A-Za-z]{22}$/;
const INTL_PREFIX = /^intl-[a-z]{2}$/i;

export function parseSpotifyCard(raw: string): CardParseResult {
  const text = raw.trim();
  if (!text) return { ok: false, reason: 'not-spotify' };

  if (/^spotify:/i.test(text)) {
    const parts = text.split(':');
    const kind = parts[1]?.toLowerCase();
    const id = parts[2] ?? '';
    if (parts.length !== 3) {
      return { ok: false, reason: 'unsupported', spotifyKind: kind };
    }
    if (kind !== 'track' && kind !== 'album') {
      return { ok: false, reason: 'unsupported', spotifyKind: kind };
    }
    if (!SPOTIFY_ID.test(id)) return { ok: false, reason: 'invalid' };
    return { ok: true, kind, id, uri: `spotify:${kind}:${id}` };
  }

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, reason: 'not-spotify' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, reason: 'not-spotify' };
  }
  if (url.hostname.toLowerCase() !== 'open.spotify.com') {
    return { ok: false, reason: 'not-spotify' };
  }

  const segments = url.pathname.split('/').filter(Boolean);
  const start = INTL_PREFIX.test(segments[0] ?? '') ? 1 : 0;
  const kind = (segments[start] ?? '').toLowerCase();
  const id = segments[start + 1] ?? '';
  if (segments.length !== start + 2) {
    return { ok: false, reason: 'unsupported', spotifyKind: kind || undefined };
  }
  if (kind !== 'track' && kind !== 'album') {
    return { ok: false, reason: 'unsupported', spotifyKind: kind || undefined };
  }
  if (!SPOTIFY_ID.test(id)) return { ok: false, reason: 'invalid' };
  return { ok: true, kind, id, uri: `spotify:${kind}:${id}` };
}

export function describeCardError(result: Extract<CardParseResult, { ok: false }>): string {
  if (result.reason === 'not-spotify') {
    return "That QR code isn't a Spotify track or album link.";
  }
  if (result.reason === 'invalid') {
    return "That Spotify link doesn't look right. Try scanning the card again.";
  }
  const kind = result.spotifyKind;
  if (kind && kind !== 'track' && kind !== 'album') {
    return `This card points to a Spotify ${kind}, which isn't supported. Only single tracks and albums work.`;
  }
  return "That Spotify link isn't supported. Only single tracks and albums work.";
}
