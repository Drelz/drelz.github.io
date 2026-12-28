import { describe, expect, it } from 'vitest';
import { AUTHORIZE_URL, SCOPES, buildAuthorizeUrl, createPkcePair, randomString } from './pkce';

describe('pkce', () => {
  it('generates unreserved random strings of the requested length', () => {
    const value = randomString(64);
    expect(value).toHaveLength(64);
    expect(value).toMatch(/^[A-Za-z0-9\-._~]+$/);
    expect(randomString(64)).not.toBe(value);
  });

  it('creates a valid S256 challenge', async () => {
    const { verifier, challenge } = await createPkcePair();
    expect(verifier).toHaveLength(64);
    expect(challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const expected = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(challenge).toBe(expected);
  });

  it('builds the Spotify authorize URL with all required parameters', () => {
    const url = new URL(
      buildAuthorizeUrl({
        clientId: 'abc123',
        redirectUri: 'https://drelz.github.io/MusicBuddy/',
        state: 'state-value',
        challenge: 'challenge-value',
      }),
    );
    expect(url.origin + url.pathname).toBe(AUTHORIZE_URL);
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('abc123');
    expect(url.searchParams.get('scope')).toBe(SCOPES.join(' '));
    expect(url.searchParams.get('redirect_uri')).toBe('https://drelz.github.io/MusicBuddy/');
    expect(url.searchParams.get('state')).toBe('state-value');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe('challenge-value');
    expect(url.searchParams.get('show_dialog')).toBe('true');
  });
});
