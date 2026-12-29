/**
 * Spotify PKCE sign-in and public metadata lookup for MusicCards.
 *
 * The client ID is a public OAuth client identifier (PKCE public client, no secret).
 * No scopes are requested: /v1/tracks and /v1/albums return public metadata for any
 * authenticated user.
 */
(() => {
  'use strict';

  const CLIENT_ID = '0ec23cf96b614705b4d13976d929050e';
  const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
  const TOKEN_URL = 'https://accounts.spotify.com/api/token';
  const API_BASE = 'https://api.spotify.com/v1';
  const AUTH_KEY = 'musiccards.auth.v1';
  const PKCE_KEY = 'musiccards.pkce.v1';
  const PKCE_MAX_AGE_MS = 10 * 60_000;
  const TOKEN_MARGIN_MS = 60_000;
  const UNRESERVED = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

  function randomString(length) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (const byte of bytes) out += UNRESERVED[byte % UNRESERVED.length];
    return out;
  }

  function base64UrlEncode(bytes) {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function createPkcePair() {
    const verifier = randomString(64);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    return { verifier, challenge: base64UrlEncode(new Uint8Array(digest)) };
  }

  function getRedirectUri() {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    // Treat .../index.html the same as the directory URL so only one URI needs registering.
    if (url.pathname.endsWith('/index.html')) {
      url.pathname = url.pathname.slice(0, -'index.html'.length);
    }
    return url.toString();
  }

  function readJson(key, storage) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeJson(key, value, storage) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be unavailable; sign-in still works for this page load.
    }
  }

  function remove(key, storage) {
    try {
      storage.removeItem(key);
    } catch {
      // ignore
    }
  }

  function clearStoredAuth() {
    remove(AUTH_KEY, localStorage);
    remove(PKCE_KEY, sessionStorage);
  }

  function getStoredAuth() {
    const auth = readJson(AUTH_KEY, localStorage);
    if (!auth || typeof auth.accessToken !== 'string') return null;
    return auth;
  }

  function isSignedIn() {
    return getStoredAuth() !== null;
  }

  function signOut() {
    clearStoredAuth();
  }

  async function beginLogin() {
    const { verifier, challenge } = await createPkcePair();
    const state = randomString(24);
    writeJson(PKCE_KEY, { state, verifier, createdAt: Date.now() }, sessionStorage);
    const url = new URL(AUTHORIZE_URL);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', CLIENT_ID);
    url.searchParams.set('redirect_uri', getRedirectUri());
    url.searchParams.set('state', state);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('code_challenge', challenge);
    window.location.assign(url.toString());
  }

  async function requestToken(params) {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      // ignore malformed response
    }
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || 'Spotify sign-in failed (' + res.status + ').');
    }
    return data;
  }

  /** Returns { kind: 'none' | 'success' | 'error', message? } and tidies the URL. */
  async function handleCallback() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('code') && !params.has('error')) return { kind: 'none' };

    const error = params.get('error');
    const state = params.get('state');
    const pending = readJson(PKCE_KEY, sessionStorage);
    remove(PKCE_KEY, sessionStorage);

    // Clean the OAuth parameters from the address bar whatever the outcome.
    const clean = new URL(window.location.href);
    clean.searchParams.delete('code');
    clean.searchParams.delete('state');
    clean.searchParams.delete('error');
    window.history.replaceState({}, '', clean.toString());

    if (error) {
      return {
        kind: 'error',
        message: error === 'access_denied' ? 'Spotify sign-in was cancelled.' : 'Spotify sign-in failed (' + error + ').',
      };
    }
    const code = params.get('code');
    if (
      !code ||
      !pending ||
      pending.state !== state ||
      !pending.verifier ||
      Date.now() - pending.createdAt > PKCE_MAX_AGE_MS
    ) {
      return { kind: 'error', message: 'Your Spotify sign-in session expired. Please try again.' };
    }

    try {
      const data = await requestToken(
        new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: getRedirectUri(),
          client_id: CLIENT_ID,
          code_verifier: pending.verifier,
        }),
      );
      writeJson(
        AUTH_KEY,
        {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || '',
          expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
        },
        localStorage,
      );
      return { kind: 'success' };
    } catch (err) {
      return { kind: 'error', message: err instanceof Error ? err.message : 'Spotify sign-in failed.' };
    }
  }

  let refreshing = null;

  async function getAccessToken() {
    const auth = getStoredAuth();
    if (!auth) return null;
    if (auth.expiresAt - Date.now() > TOKEN_MARGIN_MS) return auth.accessToken;
    if (refreshing) return refreshing;

    refreshing = (async () => {
      if (!auth.refreshToken) {
        clearStoredAuth();
        return null;
      }
      try {
        const data = await requestToken(
          new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: auth.refreshToken,
            client_id: CLIENT_ID,
          }),
        );
        const updated = {
          accessToken: data.access_token,
          refreshToken: data.refresh_token || auth.refreshToken,
          expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
        };
        writeJson(AUTH_KEY, updated, localStorage);
        return updated.accessToken;
      } catch {
        clearStoredAuth();
        return null;
      }
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  /** Returns the comma-separated artist names for a Spotify track or album ID. */
  async function fetchArtists(kind, id) {
    const token = await getAccessToken();
    if (!token) throw new Error('Spotify sign-in required');
    const res = await fetch(API_BASE + '/' + (kind === 'album' ? 'albums' : 'tracks') + '/' + encodeURIComponent(id), {
      headers: { Authorization: 'Bearer ' + token },
    });
    if (!res.ok) {
      if (res.status === 401) clearStoredAuth();
      throw new Error('Spotify metadata request failed (' + res.status + ').');
    }
    const data = await res.json();
    const names = Array.isArray(data && data.artists)
      ? data.artists.map((a) => (a && typeof a.name === 'string' ? a.name.trim() : '')).filter(Boolean)
      : [];
    return names.join(', ');
  }

  window.MusicCardsSpotify = {
    isSignedIn,
    signOut,
    beginLogin,
    handleCallback,
    getAccessToken,
    fetchArtists,
    getRedirectUri,
    getClientId: () => CLIENT_ID,
  };
})();
