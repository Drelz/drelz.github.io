import { AUTHORIZE_URL, TOKEN_URL, buildAuthorizeUrl, createPkcePair, randomString } from './pkce';

const AUTH_KEY = 'musicbuddy.auth.v1';
const PKCE_KEY = 'musicbuddy.pkce.v1';
const ACCESS_TOKEN_MARGIN_MS = 60_000;
const PKCE_MAX_AGE_MS = 10 * 60_000;

export const NETWORK_ERROR_MESSAGE =
  'Could not reach Spotify. Check your internet connection and try again.';

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  authorizedAt: number;
  scope: string;
}

interface PendingLogin {
  state: string;
  verifier: string;
  createdAt: number;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
}

export type LoginCallbackResult =
  | { kind: 'none' }
  | { kind: 'success'; auth: StoredAuth }
  | { kind: 'error'; message: string };

export class AuthExpiredError extends Error {
  constructor(message = 'Your Spotify session expired. Sign in again.') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export class AuthRefreshError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthRefreshError';
    this.status = status;
  }
}

function readJson<T>(key: string, storage: Storage): T | null {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown, storage: Storage): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; the app still works for this page load.
  }
}

function remove(key: string, storage: Storage): void {
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

export function getClientId(): string {
  return (import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '').trim();
}

export function getRedirectUri(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString();
}

export function getStoredAuth(): StoredAuth | null {
  const auth = readJson<StoredAuth>(AUTH_KEY, localStorage);
  if (!auth || typeof auth.accessToken !== 'string' || typeof auth.refreshToken !== 'string') {
    return null;
  }
  return auth;
}

export function hasStoredAuth(): boolean {
  return getStoredAuth() !== null;
}

let authEpoch = 0;

export function clearStoredAuth(): void {
  authEpoch += 1;
  refreshing = null;
  remove(AUTH_KEY, localStorage);
  remove(PKCE_KEY, sessionStorage);
}

export function expireStoredSession(): void {
  clearStoredAuth();
}

export async function beginLogin(): Promise<string> {
  clearStoredAuth();
  const clientId = getClientId();
  if (!clientId) {
    throw new AuthRefreshError('Spotify client ID is not configured.', 0);
  }
  const { verifier, challenge } = await createPkcePair();
  const state = randomString(24);
  writeJson(PKCE_KEY, { state, verifier, createdAt: Date.now() } satisfies PendingLogin, sessionStorage);
  return buildAuthorizeUrl({ clientId, redirectUri: getRedirectUri(), state, challenge });
}

async function requestToken(params: URLSearchParams): Promise<{ status: number; data: TokenResponse }> {
  let response: Response;
  try {
    response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
  } catch {
    throw new AuthRefreshError(NETWORK_ERROR_MESSAGE, 0);
  }
  let data: TokenResponse;
  try {
    data = (await response.json()) as TokenResponse;
  } catch {
    data = {};
  }
  return { status: response.status, data };
}

function describeTokenError(status: number, data: TokenResponse): string {
  const detail = data.error_description || data.error || `status ${status}`;
  return `Spotify sign-in failed: ${detail}. Tap below to try again.`;
}

function isTerminalTokenError(status: number, data: TokenResponse): boolean {
  if (status === 401) return true;
  if (status !== 400) return false;
  return (
    data.error === 'invalid_grant' ||
    data.error === 'invalid_client' ||
    data.error === 'unauthorized_client' ||
    data.error === 'invalid_request'
  );
}

export async function exchangeLoginCallback(search: string): Promise<LoginCallbackResult> {
  const params = new URLSearchParams(search);
  const error = params.get('error');
  if (error) {
    remove(PKCE_KEY, sessionStorage);
    return {
      kind: 'error',
      message:
        error === 'access_denied'
          ? 'Spotify sign-in was cancelled. Tap below to try again.'
          : `Spotify sign-in failed (${error}). Tap below to try again.`,
    };
  }

  const code = params.get('code');
  const state = params.get('state');
  if (!code && !state) return { kind: 'none' };

  const pending = readJson<PendingLogin>(PKCE_KEY, sessionStorage);
  remove(PKCE_KEY, sessionStorage);
  if (!code) {
    return { kind: 'error', message: 'Spotify sign-in did not return a code. Tap below to try again.' };
  }
  if (
    !pending ||
    pending.state !== state ||
    !pending.verifier ||
    Date.now() - pending.createdAt > PKCE_MAX_AGE_MS
  ) {
    return {
      kind: 'error',
      message: 'Your sign-in session expired. Tap below to try again.',
    };
  }

  const clientId = getClientId();
  const epoch = authEpoch;
  try {
    const { status, data } = await requestToken(
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: getRedirectUri(),
        client_id: clientId,
        code_verifier: pending.verifier,
      }),
    );
    if (status !== 200 || !data.access_token || !data.refresh_token) {
      return { kind: 'error', message: describeTokenError(status, data) };
    }
    if (epoch !== authEpoch) return { kind: 'none' };
    const now = Date.now();
    const auth: StoredAuth = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: now + (Number(data.expires_in) || 3600) * 1000,
      authorizedAt: now,
      scope: data.scope ?? '',
    };
    writeJson(AUTH_KEY, auth, localStorage);
    return { kind: 'success', auth };
  } catch (err) {
    return {
      kind: 'error',
      message: err instanceof AuthRefreshError ? err.message : 'Spotify sign-in failed. Tap below to try again.',
    };
  }
}

let refreshing: Promise<string> | null = null;

export async function getAccessToken(force = false): Promise<string> {
  const auth = getStoredAuth();
  if (!auth) throw new AuthExpiredError();
  if (!force && auth.expiresAt - Date.now() > ACCESS_TOKEN_MARGIN_MS) {
    return auth.accessToken;
  }
  if (refreshing) return refreshing;

  const epoch = authEpoch;
  refreshing = refreshAccessToken(auth, epoch).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refreshAccessToken(auth: StoredAuth, epoch: number): Promise<string> {
  const { status, data } = await requestToken(
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: auth.refreshToken,
      client_id: getClientId(),
    }),
  );

  if (epoch !== authEpoch) throw new AuthExpiredError();
  if (isTerminalTokenError(status, data) || data.error === 'invalid_grant') {
    expireStoredSession();
    throw new AuthExpiredError();
  }
  if (status !== 200 || !data.access_token) {
    throw new AuthRefreshError(
      status === 429
        ? 'Spotify is busy right now. Wait a moment and try again.'
        : status === 0
          ? NETWORK_ERROR_MESSAGE
          : `Could not refresh your Spotify session (status ${status}).`,
      status,
    );
  }

  const updated: StoredAuth = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || auth.refreshToken,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    authorizedAt: auth.authorizedAt,
    scope: data.scope ?? auth.scope,
  };
  writeJson(AUTH_KEY, updated, localStorage);
  return updated.accessToken;
}

export { AUTHORIZE_URL };
