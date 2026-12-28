import { describe, expect, it } from 'vitest';
import { describeCardError, parseSpotifyCard } from './card';

const TRACK_ID = '4uLU6hMCjMI75M1A2tKUQC';
const ALBUM_ID = '1DFixLWuPvk3daFJTSNsFw';

describe('parseSpotifyCard', () => {
  it('parses a track link with query params', () => {
    expect(parseSpotifyCard(`https://open.spotify.com/track/${TRACK_ID}?si=abc123`)).toEqual({
      ok: true,
      kind: 'track',
      id: TRACK_ID,
      uri: `spotify:track:${TRACK_ID}`,
    });
  });

  it('parses an intl album link', () => {
    expect(parseSpotifyCard(`  https://open.spotify.com/intl-da/album/${ALBUM_ID}?si=xyz  `)).toEqual({
      ok: true,
      kind: 'album',
      id: ALBUM_ID,
      uri: `spotify:album:${ALBUM_ID}`,
    });
  });

  it('parses spotify: URIs', () => {
    expect(parseSpotifyCard(`spotify:track:${TRACK_ID}`)).toEqual({
      ok: true,
      kind: 'track',
      id: TRACK_ID,
      uri: `spotify:track:${TRACK_ID}`,
    });
    expect(parseSpotifyCard(`spotify:album:${ALBUM_ID}`)).toEqual({
      ok: true,
      kind: 'album',
      id: ALBUM_ID,
      uri: `spotify:album:${ALBUM_ID}`,
    });
  });

  it('rejects other Spotify content types', () => {
    const playlist = parseSpotifyCard(`https://open.spotify.com/playlist/${ALBUM_ID}`);
    expect(playlist).toEqual({ ok: false, reason: 'unsupported', spotifyKind: 'playlist' });
    expect(describeCardError(playlist as Extract<typeof playlist, { ok: false }>)).toContain('playlist');

    const artist = parseSpotifyCard(`spotify:artist:${ALBUM_ID}`);
    expect(artist).toEqual({ ok: false, reason: 'unsupported', spotifyKind: 'artist' });

    const episode = parseSpotifyCard(`https://open.spotify.com/episode/${ALBUM_ID}`);
    expect(episode).toEqual({ ok: false, reason: 'unsupported', spotifyKind: 'episode' });
  });

  it('rejects non-Spotify and malformed codes', () => {
    expect(parseSpotifyCard('https://example.com/track/' + TRACK_ID)).toEqual({
      ok: false,
      reason: 'not-spotify',
    });
    expect(parseSpotifyCard('hello world')).toEqual({ ok: false, reason: 'not-spotify' });
    expect(parseSpotifyCard(`https://open.spotify.com/track/short`)).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(parseSpotifyCard(`https://open.spotify.com/track/${TRACK_ID}/extra`)).toEqual({
      ok: false,
      reason: 'unsupported',
      spotifyKind: 'track',
    });
  });
});
