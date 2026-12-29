import {
  AuthExpiredError,
  AuthRefreshError,
  NETWORK_ERROR_MESSAGE,
  expireStoredSession,
  getAccessToken,
} from './auth';
import {
  DEFAULT_GRACE_SECONDS,
  clampGraceSeconds,
  computeBufferStatus,
  type BufferMode,
  type BufferStatus,
} from './bufferPolicy';
import { describeCardError, parseSpotifyCard, type CardKind } from './card';
import {
  END_PAUSE_WINDOW_MS,
  NATURAL_END_TOLERANCE_MS,
  STOP_LEAD_MS,
  computeRemainingMs,
  findTargetIndex,
  type PlaybackTarget,
} from './playbackMath';
import {
  describeApiError,
  fetchAlbumTarget,
  fetchTrackTarget,
  startPlayback,
} from './spotifyApi';
import { loadSpotifySdk } from './spotifySdk';
import type { SpotifyNamespace, SpotifyPlaybackState, SpotifyPlayer } from './spotifySdkTypes';

const CONNECT_TIMEOUT_MS = 18000;
const RECONNECT_DELAY_MS = 1800;
const MAX_RECONNECT_ATTEMPTS = 5;
const START_TIMEOUT_MS = 10000;
const VERIFY_DELAY_MS = 600;
const NOTICE_TTL_MS = 7000;
const PREVIEW_TTL_MS = 60_000;
const DONE_NOTICE = 'Done — scan another card.';
const AUTOPLAY_NOTICE = 'Stopped — Spotify started playing something else.';

export interface Notice {
  id: number;
  tone: 'info' | 'ok' | 'error';
  text: string;
}

export type NowPlayingStatus = 'starting' | 'playing' | 'paused' | 'finishing';

export interface CardPreview {
  kind: CardKind;
  title: string;
  subtitle: string;
  imageUrl?: string;
  trackCount: number;
}

export interface NowPlayingView {
  kind: CardKind;
  title: string;
  subtitle: string;
  imageUrl?: string;
  trackTitle: string;
  trackArtists: string;
  status: NowPlayingStatus;
  positionMs: number;
  durationMs: number;
  trackIndex: number;
  trackCount: number;
  updatedAt: number;
}

export interface QueuedCardView {
  kind: CardKind;
  title: string;
  subtitle: string;
  imageUrl?: string;
}

export interface EngineSnapshot {
  connection: 'idle' | 'connecting' | 'ready' | 'error';
  connectionError: string | null;
  authExpired: boolean;
  notice: Notice | null;
  pendingKind: CardKind | null;
  nowPlaying: NowPlayingView | null;
  bufferMode: BufferMode;
  bufferGraceSeconds: number;
  bufferOpen: boolean;
  bufferWaitMs: number;
  queued: QueuedCardView | null;
}

interface ActiveTarget {
  target: PlaybackTarget;
  generation: number;
  started: boolean;
  trackIndex: number;
  lastPositionMs: number;
  lastDurationMs: number;
  lastPaused: boolean;
  lastUpdatedAt: number;
  completing: boolean;
  startTimer: number | null;
  stopTimer: number | null;
  verifyTimer: number | null;
}

export class PlaybackEngine {
  private listeners = new Set<() => void>();
  private snapshot: EngineSnapshot = {
    connection: 'idle',
    connectionError: null,
    authExpired: false,
    notice: null,
    pendingKind: null,
    nowPlaying: null,
    bufferMode: 'start',
    bufferGraceSeconds: DEFAULT_GRACE_SECONDS,
    bufferOpen: true,
    bufferWaitMs: 0,
    queued: null,
  };

  private player: SpotifyPlayer | null = null;
  private playerEpoch = 0;
  private deviceId: string | null = null;
  private connection: EngineSnapshot['connection'] = 'idle';
  private connectionError: string | null = null;
  private authExpired = false;
  private notice: Notice | null = null;
  private noticeSeq = 0;
  private noticeTimer: number | null = null;

  private connectTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private requestSeq = 0;
  private generation = 0;
  private abortController: AbortController | null = null;
  private previewSeq = 0;
  private prepared: { text: string; target: PlaybackTarget; at: number } | null = null;
  private pendingKind: CardKind | null = null;
  private active: ActiveTarget | null = null;
  private queued: PlaybackTarget | null = null;
  private bufferMode: BufferMode = 'start';
  private bufferGraceSeconds = DEFAULT_GRACE_SECONDS;
  private bufferTimer: number | null = null;
  private playChain: Promise<void> = Promise.resolve();

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): EngineSnapshot => this.snapshot;

  private emit(): void {
    const active = this.active;
    let nowPlaying: NowPlayingView | null = null;
    if (active) {
      const { target } = active;
      const index = active.trackIndex >= 0 ? active.trackIndex : 0;
      const track = target.tracks[index];
      const status: NowPlayingStatus = !active.started
        ? 'starting'
        : active.completing
          ? 'finishing'
          : active.lastPaused
            ? 'paused'
            : 'playing';
      nowPlaying = {
        kind: target.kind,
        title: target.title,
        subtitle: target.subtitle,
        imageUrl: target.imageUrl,
        trackTitle: track?.name ?? target.title,
        trackArtists: track ? track.artists.join(', ') : target.subtitle,
        status,
        positionMs: active.lastPositionMs,
        durationMs: active.lastDurationMs || track?.durationMs || 0,
        trackIndex: index,
        trackCount: target.tracks.length,
        updatedAt: active.lastUpdatedAt,
      };
    }
    const buffer = this.getBufferStatus();
    this.armBufferTimer(buffer);
    const queued = this.queued;
    this.snapshot = {
      connection: this.connection,
      connectionError: this.connectionError,
      authExpired: this.authExpired,
      notice: this.notice,
      pendingKind: this.pendingKind,
      nowPlaying,
      bufferMode: this.bufferMode,
      bufferGraceSeconds: this.bufferGraceSeconds,
      bufferOpen: buffer.accepting,
      bufferWaitMs: buffer.waitMs,
      queued: queued
        ? {
            kind: queued.kind,
            title: queued.title,
            subtitle: queued.subtitle,
            imageUrl: queued.imageUrl,
          }
        : null,
    };
    for (const listener of this.listeners) listener();
  }

  private clearBufferTimer(): void {
    if (this.bufferTimer !== null) window.clearTimeout(this.bufferTimer);
    this.bufferTimer = null;
  }

  /** Position of the currently playing track (not the full remaining album). */
  private currentTrackPosition(): { positionMs: number; durationMs: number } {
    const active = this.active;
    if (!active || !active.started) return { positionMs: 0, durationMs: 0 };
    const elapsed = active.lastPaused ? 0 : Math.max(0, Date.now() - active.lastUpdatedAt);
    const durationMs = active.lastDurationMs;
    const positionMs = active.lastPositionMs + elapsed;
    return {
      positionMs: durationMs > 0 ? Math.min(durationMs, positionMs) : positionMs,
      durationMs,
    };
  }

  private getBufferStatus(): BufferStatus {
    if (!this.active || !this.active.started || this.authExpired) {
      return { accepting: true, waitMs: 0 };
    }
    const { positionMs, durationMs } = this.currentTrackPosition();
    return computeBufferStatus(this.bufferMode, positionMs, durationMs, this.bufferGraceSeconds * 1000);
  }

  private armBufferTimer(status: BufferStatus): void {
    this.clearBufferTimer();
    if (status.accepting || status.waitMs <= 0) return;
    this.bufferTimer = window.setTimeout(() => {
      this.bufferTimer = null;
      if (this.active && this.active.started && !this.authExpired) this.emit();
    }, status.waitMs + 50);
  }

  /**
   * Whether a scanned card may be accepted right now: to start the first song
   * when idle, or to fill/replace the single queue slot while a song is playing.
   */
  private scanGateReason(): 'ok' | 'buffer' | 'busy' {
    if (this.authExpired || this.connection !== 'ready' || !this.deviceId) return 'busy';
    if (!this.active || !this.active.started) {
      return !this.active && this.queued === null && this.pendingKind === null ? 'ok' : 'busy';
    }
    return this.getBufferStatus().accepting ? 'ok' : 'buffer';
  }

  canScanCard = (): boolean => this.scanGateReason() === 'ok';

  setBufferSettings = (mode: BufferMode, graceSeconds: number): void => {
    this.bufferMode = mode;
    this.bufferGraceSeconds = clampGraceSeconds(graceSeconds);
    this.emit();
  };

  setBufferMode = (mode: BufferMode): void => {
    this.setBufferSettings(mode, this.bufferGraceSeconds);
  };

  private setNotice(tone: Notice['tone'], text: string): void {
    if (this.noticeTimer !== null) window.clearTimeout(this.noticeTimer);
    const id = ++this.noticeSeq;
    this.notice = { id, tone, text };
    this.emit();
    this.noticeTimer = window.setTimeout(() => {
      this.noticeTimer = null;
      if (this.notice?.id === id) {
        this.notice = null;
        this.emit();
      }
    }, NOTICE_TTL_MS);
  }

  private clearNoticeTimer(): void {
    if (this.noticeTimer !== null) window.clearTimeout(this.noticeTimer);
    this.noticeTimer = null;
  }

  private setConnection(connection: EngineSnapshot['connection'], error: string | null): void {
    this.connection = connection;
    this.connectionError = error;
    this.emit();
  }

  private isConnecting(): boolean {
    return this.connection === 'connecting';
  }

  private clearConnectTimer(): void {
    if (this.connectTimer !== null) window.clearTimeout(this.connectTimer);
    this.connectTimer = null;
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private clearActiveTimers(active: ActiveTarget): void {
    if (active.startTimer !== null) window.clearTimeout(active.startTimer);
    if (active.stopTimer !== null) window.clearTimeout(active.stopTimer);
    if (active.verifyTimer !== null) window.clearTimeout(active.verifyTimer);
    active.startTimer = null;
    active.stopTimer = null;
    active.verifyTimer = null;
  }

  private disconnectPlayer(): void {
    const player = this.player;
    this.player = null;
    if (player) {
      try {
        player.disconnect();
      } catch {
        // ignore
      }
    }
  }

  private failConnection(message: string): void {
    this.clearConnectTimer();
    this.clearReconnectTimer();
    this.playerEpoch += 1;
    this.deviceId = null;
    this.disconnectPlayer();
    this.setConnection('error', message);
  }

  private armReconnect(epoch: number): void {
    this.clearReconnectTimer();
    this.reconnectAttempts += 1;
    if (this.reconnectAttempts > MAX_RECONNECT_ATTEMPTS) {
      this.failConnection('The Spotify player disconnected. Tap Retry to reconnect.');
      return;
    }
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (epoch !== this.playerEpoch || !this.player || this.deviceId) return;
      void this.player
        .connect()
        .then((ok) => {
          if (epoch === this.playerEpoch && !ok && !this.deviceId) this.armReconnect(epoch);
        })
        .catch(() => {
          if (epoch === this.playerEpoch) this.failConnection('The Spotify player disconnected. Tap Retry to reconnect.');
        });
    }, RECONNECT_DELAY_MS);
  }

  private onAuthError(err: unknown): void {
    if (err instanceof AuthExpiredError) {
      this.handleAuthExpired();
      return;
    }
    const message =
      err instanceof AuthRefreshError ? err.message : NETWORK_ERROR_MESSAGE;
    if (this.connection === 'connecting') this.failConnection(message);
    else this.setNotice('error', message);
  }

  private handleAuthExpired(): void {
    if (this.authExpired) return;
    expireStoredSession();
    this.authExpired = true;
    this.generation += 1;
    this.requestSeq += 1;
    this.abortController?.abort();
    this.abortController = null;
    this.prepared = null;
    this.pendingKind = null;
    this.queued = null;
    this.clearBufferTimer();
    if (this.active) {
      this.clearActiveTimers(this.active);
      this.active = null;
    }
    this.clearConnectTimer();
    this.clearReconnectTimer();
    this.clearNoticeTimer();
    this.notice = null;
    this.playerEpoch += 1;
    const player = this.player;
    this.player = null;
    this.deviceId = null;
    this.connection = 'idle';
    this.connectionError = null;
    if (player) {
      try {
        void Promise.resolve(player.pause()).catch(() => {});
      } catch {
        // ignore
      }
      try {
        player.disconnect();
      } catch {
        // ignore
      }
    }
    this.emit();
  }

  initialize = async (): Promise<void> => {
    if (this.connection === 'connecting' || this.connection === 'ready' || this.authExpired) return;

    const epoch = ++this.playerEpoch;
    this.disconnectPlayer();
    this.clearConnectTimer();
    this.clearReconnectTimer();
    this.reconnectAttempts = 0;
    this.setConnection('connecting', null);

    let namespace: SpotifyNamespace;
    try {
      namespace = await loadSpotifySdk();
    } catch (err) {
      if (epoch !== this.playerEpoch) return;
      this.failConnection(err instanceof Error ? err.message : 'Could not load the Spotify player.');
      return;
    }
    if (epoch !== this.playerEpoch) return;

    let player: SpotifyPlayer;
    try {
      player = new namespace.Player({
        name: 'MusicBuddy',
        getOAuthToken: (callback) => {
          void getAccessToken()
            .then((token) => {
              if (epoch === this.playerEpoch) callback(token);
            })
            .catch((err: unknown) => {
              if (epoch === this.playerEpoch) this.onAuthError(err);
            });
        },
      });
    } catch (err) {
      if (epoch !== this.playerEpoch) return;
      this.failConnection(err instanceof Error ? err.message : 'Could not create the Spotify player.');
      return;
    }

    this.player = player;
    const guard = <T extends unknown[]>(fn: (...args: T) => void) => (...args: T) => {
      if (epoch === this.playerEpoch) fn(...args);
    };

    player.addListener(
      'ready',
      guard(({ device_id }) => {
        if (!device_id) return;
        this.reconnectAttempts = 0;
        this.clearConnectTimer();
        this.clearReconnectTimer();
        this.deviceId = device_id;
        this.setConnection('ready', null);
      }),
    );

    player.addListener(
      'not_ready',
      guard(() => {
        this.clearConnectTimer();
        this.deviceId = null;
        if (this.authExpired) return;
        this.setConnection('connecting', null);
        this.armReconnect(epoch);
      }),
    );

    player.addListener('player_state_changed', guard((state) => this.handleState(state)));

    player.addListener(
      'autoplay_failed',
      guard(() => {
        this.setNotice('info', 'Chrome paused the sound. Tap the screen, then scan the card again.');
      }),
    );

    for (const event of [
      'initialization_error',
      'authentication_error',
      'account_error',
      'playback_error',
    ] as const) {
      player.addListener(
        event,
        guard(({ message }) => {
          if (event === 'playback_error') {
            this.setNotice('error', message || "Spotify couldn't play that. Try scanning the card again.");
            return;
          }
          if (event === 'authentication_error') {
            void getAccessToken()
              .then(() => {
                if (epoch === this.playerEpoch) {
                  this.failConnection('Spotify rejected the player authentication. Tap Retry.');
                }
              })
              .catch((err: unknown) => {
                if (epoch === this.playerEpoch) this.onAuthError(err);
              });
            return;
          }
          const fallback =
            event === 'account_error'
              ? 'Spotify Premium is required for playback in this app.'
              : 'Could not initialize the Spotify player in this browser.';
          this.failConnection(message || fallback);
        }),
      );
    }

    this.connectTimer = window.setTimeout(() => {
      if (epoch === this.playerEpoch && this.connection === 'connecting') {
        this.failConnection('Timed out connecting to Spotify playback. Tap Retry to try again.');
      }
    }, CONNECT_TIMEOUT_MS);

    try {
      const connected = await player.connect();
      if (!connected && epoch === this.playerEpoch && this.isConnecting()) {
        this.failConnection('Could not connect to Spotify playback. Tap Retry to try again.');
      }
    } catch (err) {
      if (epoch === this.playerEpoch && this.isConnecting()) {
        this.failConnection(
          err instanceof Error ? err.message : 'Could not connect to Spotify playback. Tap Retry to try again.',
        );
      }
    }
  };

  retryConnect = async (): Promise<void> => {
    this.connection = 'idle';
    this.connectionError = null;
    await this.initialize();
  };

  activateAudio = async (): Promise<void> => {
    const player = this.player;
    if (!player || this.connection !== 'ready') return;
    try {
      await player.activateElement();
    } catch {
      // Best effort: Chrome gesture unlocking.
    }
  };

  private enqueuePlay(task: () => Promise<void>): Promise<void> {
    const next = this.playChain.then(task, task);
    this.playChain = next.catch(() => {});
    return next;
  }

  private async pausePlayerSafe(): Promise<void> {
    const player = this.player;
    if (!player) return;
    try {
      await player.pause();
    } catch {
      // ignore
    }
  }

  private pauseThroughQueue(): void {
    void this.enqueuePlay(async () => {
      await this.pausePlayerSafe();
    });
  }

  private async getStateSafe(): Promise<SpotifyPlaybackState | null> {
    const player = this.player;
    if (!player) return null;
    try {
      return await player.getCurrentState();
    } catch {
      return null;
    }
  }

  private async loadTarget(
    parsed: Extract<ReturnType<typeof parseSpotifyCard>, { ok: true }>,
  ): Promise<PlaybackTarget> {
    return parsed.kind === 'album'
      ? await fetchAlbumTarget(parsed.id)
      : await fetchTrackTarget(parsed.id);
  }

  previewCard = async (raw: string): Promise<CardPreview | null> => {
    if (this.authExpired) return null;
    const parsed = parseSpotifyCard(raw);
    if (!parsed.ok) return null;
    const seq = ++this.previewSeq;
    try {
      const target = await this.loadTarget(parsed);
      if (seq !== this.previewSeq || this.authExpired) return null;
      this.prepared = { text: raw.trim(), target, at: Date.now() };
      return {
        kind: target.kind,
        title: target.title,
        subtitle: target.subtitle,
        imageUrl: target.imageUrl,
        trackCount: target.tracks.length,
      };
    } catch (err) {
      if (seq !== this.previewSeq) return null;
      if (err instanceof AuthExpiredError) this.handleAuthExpired();
      return null;
    }
  };

  handleCardText = async (raw: string): Promise<void> => {
    if (this.authExpired) return;
    if (this.connection !== 'ready' || !this.deviceId) {
      this.setNotice('info', 'The Spotify player is still connecting. Try scanning again in a moment.');
      return;
    }

    const parsed = parseSpotifyCard(raw);
    if (!parsed.ok) {
      this.setNotice('error', describeCardError(parsed));
      return;
    }

    // Scans during the grace timer (or while a start is in progress) are ignored.
    // A full queue still accepts a replacement; it never overtakes the current song.
    if (this.scanGateReason() !== 'ok') {
      this.prepared = null;
      return;
    }

    const seq = ++this.requestSeq;
    this.abortController?.abort();
    const controller = new AbortController();
    this.abortController = controller;
    this.pendingKind = parsed.kind;
    this.emit();

    const cached =
      this.prepared &&
      this.prepared.text === raw.trim() &&
      Date.now() - this.prepared.at < PREVIEW_TTL_MS
        ? this.prepared.target
        : null;
    this.prepared = null;

    let target: PlaybackTarget;
    if (cached) {
      target = cached;
    } else {
      try {
        target = await this.loadTarget(parsed);
      } catch (err) {
        if (seq !== this.requestSeq) return;
        this.abortController = null;
        this.pendingKind = null;
        if (err instanceof AuthExpiredError) {
          this.handleAuthExpired();
          return;
        }
        this.setNotice('error', describeApiError(err, 'load'));
        return;
      }
    }

    if (seq !== this.requestSeq || this.authExpired) return;
    this.abortController = null;
    this.pendingKind = null;

    // Once a song is playing, a new card fills or replaces the single queue slot.
    if (this.active && this.active.started) {
      if (!this.getBufferStatus().accepting) return;
      const replacing = this.queued !== null;
      this.queued = target;
      this.emit();
      this.setNotice('ok', replacing ? 'Queue updated — the new card is up next.' : 'Card added to the queue — it will play next.');
      return;
    }

    // A different song is already starting; do not overtake it.
    if (this.active) return;

    const active = this.beginTarget(target);
    this.emit();
    await this.playActive(active);
  };

  private async playActive(active: ActiveTarget): Promise<void> {
    await this.enqueuePlay(async () => {
      if (active !== this.active) return;
      const deviceId = this.deviceId;
      if (!deviceId) {
        await this.failActiveInQueue(active, "The Spotify player went offline. Tap Retry and scan the card again.");
        return;
      }
      let error: unknown = null;
      try {
        await startPlayback(deviceId, active.target);
      } catch (err) {
        error = err;
      }
      if (active !== this.active) {
        // The play request may have succeeded after Stop/supersede: undo it here,
        // before any queued replacement play request is sent.
        await this.pausePlayerSafe();
        return;
      }
      if (error !== null) {
        if (error instanceof AuthExpiredError) {
          this.handleAuthExpired();
          return;
        }
        await this.failActiveInQueue(active, describeApiError(error, 'start'));
      }
    });
  }

  private promoteQueued(): void {
    const target = this.queued;
    if (!target || this.authExpired || this.connection !== 'ready' || !this.deviceId) return;
    this.queued = null;
    const active = this.beginTarget(target);
    this.emit();
    void this.playActive(active);
  }

  private beginTarget(target: PlaybackTarget): ActiveTarget {
    this.generation += 1;
    if (this.active) this.clearActiveTimers(this.active);
    const active: ActiveTarget = {
      target,
      generation: this.generation,
      started: false,
      trackIndex: -1,
      lastPositionMs: 0,
      lastDurationMs: target.tracks[0]?.durationMs ?? 0,
      lastPaused: false,
      lastUpdatedAt: Date.now(),
      completing: false,
      startTimer: window.setTimeout(() => {
        if (active.startTimer === null) return;
        active.startTimer = null;
        void this.onStartTimeout(active);
      }, START_TIMEOUT_MS),
      stopTimer: null,
      verifyTimer: null,
    };
    this.active = active;
    return active;
  }

  private async onStartTimeout(active: ActiveTarget): Promise<void> {
    if (active !== this.active || active.started) return;
    const state = await this.getStateSafe();
    if (active !== this.active) return;
    if (state !== null && findTargetIndex(state, active.target) >= 0) {
      this.handleState(state);
      return;
    }
    await this.failActive(
      active,
      "Spotify didn't start playing that. Make sure your phone is connected and try scanning the card again.",
    );
  }

  private async failActive(active: ActiveTarget, message: string): Promise<void> {
    if (active !== this.active) return;
    this.clearActiveTimers(active);
    this.active = null;
    this.queued = null;
    this.emit();
    await this.pauseThroughQueue();
    if (this.active === null) this.setNotice('error', message);
  }

  private async failActiveInQueue(active: ActiveTarget, message: string): Promise<void> {
    if (active !== this.active) return;
    this.clearActiveTimers(active);
    this.active = null;
    this.queued = null;
    this.emit();
    await this.pausePlayerSafe();
    if (this.active === null) this.setNotice('error', message);
  }

  private finishActive(
    active: ActiveTarget,
    notice?: { tone: Notice['tone']; text: string } | null,
  ): void {
    if (active !== this.active) return;
    this.clearActiveTimers(active);
    this.active = null;
    if (this.queued && !this.authExpired && this.connection === 'ready') {
      this.promoteQueued();
      return;
    }
    if (notice) this.setNotice(notice.tone, notice.text);
    else this.emit();
  }

  private clearStopTimer(active: ActiveTarget): void {
    if (active.stopTimer !== null) window.clearTimeout(active.stopTimer);
    active.stopTimer = null;
  }

  private clearVerifyTimer(active: ActiveTarget): void {
    if (active.verifyTimer !== null) window.clearTimeout(active.verifyTimer);
    active.verifyTimer = null;
  }

  private armStopTimer(active: ActiveTarget, remainingMs: number): void {
    this.clearStopTimer(active);
    this.clearVerifyTimer(active);
    const delay = Math.max(0, remainingMs - STOP_LEAD_MS);
    active.stopTimer = window.setTimeout(() => {
      active.stopTimer = null;
      void this.onStopTimer(active);
    }, delay);
  }

  private async onStopTimer(active: ActiveTarget): Promise<void> {
    if (active !== this.active) return;
    const state = await this.getStateSafe();
    if (active !== this.active) return;
    if (state === null) {
      this.finishActive(active);
      return;
    }
    this.handleState(state, true);
  }

  private armVerifyTimer(active: ActiveTarget): void {
    this.clearVerifyTimer(active);
    active.verifyTimer = window.setTimeout(() => {
      active.verifyTimer = null;
      void this.verifyCompleting(active);
    }, VERIFY_DELAY_MS);
  }

  private async verifyCompleting(active: ActiveTarget): Promise<void> {
    if (active !== this.active || !active.completing) return;
    const state = await this.getStateSafe();
    if (active !== this.active || !active.completing) return;
    if (state === null) {
      this.finishActive(active);
      return;
    }
    const index = findTargetIndex(state, active.target);
    if (index < 0) {
      this.handleState(state);
      return;
    }
    const remaining = computeRemainingMs(state, active.target, index);
    if (state.paused) {
      this.finishActive(active, { tone: 'info', text: DONE_NOTICE });
      return;
    }
    if (remaining > NATURAL_END_TOLERANCE_MS) {
      active.completing = false;
      this.handleState(state);
      return;
    }
    this.beginEndPause(active);
  }

  private beginEndPause(active: ActiveTarget): void {
    if (active !== this.active) return;
    active.completing = true;
    this.clearStopTimer(active);
    this.emit();
    void this.enqueuePlay(async () => {
      await this.pausePlayerSafe();
      if (active === this.active && active.completing) this.armVerifyTimer(active);
    });
  }

  private handleState(state: SpotifyPlaybackState | null, allowPauseWindow = false): void {
    const active = this.active;
    if (!active) return;

    if (state === null) {
      if (active.started) this.finishActive(active);
      return;
    }

    const index = findTargetIndex(state, active.target);

    if (index < 0) {
      if (!active.started) return; // Stale state while the new play command applies.
      if (!state.paused) {
        active.completing = true;
        this.pauseThroughQueue();
        if (!this.queued) this.setNotice('info', AUTOPLAY_NOTICE);
      }
      this.finishActive(active);
      return;
    }

    active.trackIndex = index;
    const track = active.target.tracks[index];
    const stateDuration = Number.isFinite(state.duration) && state.duration > 0 ? state.duration : 0;
    const currentDuration = stateDuration || track.durationMs;
    const rawPosition = Number.isFinite(state.position) ? state.position : 0;
    active.lastPositionMs = Math.max(0, Math.min(rawPosition, Math.max(currentDuration, track.durationMs, 0)));
    active.lastDurationMs = currentDuration || track.durationMs;
    active.lastPaused = state.paused;
    active.lastUpdatedAt = Date.now();

    const remaining = computeRemainingMs(state, active.target, index);

    if (
      active.started &&
      state.paused &&
      (active.completing || remaining <= NATURAL_END_TOLERANCE_MS)
    ) {
      this.finishActive(active, { tone: 'info', text: DONE_NOTICE });
      return;
    }

    if (!active.started) {
      active.started = true;
      if (active.startTimer !== null) window.clearTimeout(active.startTimer);
      active.startTimer = null;
    }

    if (state.paused) {
      active.completing = false;
      this.clearStopTimer(active);
      this.clearVerifyTimer(active);
      this.emit();
      return;
    }

    if (active.completing) {
      if (remaining > STOP_LEAD_MS + END_PAUSE_WINDOW_MS + NATURAL_END_TOLERANCE_MS) {
        active.completing = false;
      } else {
        this.armVerifyTimer(active);
        this.emit();
        return;
      }
    }

    const pauseThreshold = STOP_LEAD_MS + (allowPauseWindow ? END_PAUSE_WINDOW_MS : 0);
    if (remaining <= pauseThreshold) {
      this.beginEndPause(active);
      return;
    }

    this.armStopTimer(active, remaining);
    this.emit();
  }

  stop = (): void => {
    this.requestSeq += 1;
    this.previewSeq += 1;
    this.abortController?.abort();
    this.abortController = null;
    this.prepared = null;
    this.generation += 1;
    this.pendingKind = null;
    this.queued = null;
    this.clearBufferTimer();
    if (this.active) {
      this.clearActiveTimers(this.active);
      this.active = null;
    }
    this.emit();
    this.pauseThroughQueue();
  };

  resume = async (): Promise<void> => {
    const player = this.player;
    const active = this.active;
    if (!player || !active || !active.started || this.authExpired) return;
    try {
      await player.resume();
    } catch {
      this.setNotice('error', "Couldn't resume playback. Tap the MusicBuddy name 3 times to exit, then scan again.");
    }
  };

  shutdown = (): void => {
    this.playerEpoch += 1;
    this.generation += 1;
    this.requestSeq += 1;
    this.previewSeq += 1;
    this.abortController?.abort();
    this.abortController = null;
    this.prepared = null;
    this.pendingKind = null;
    this.queued = null;
    this.clearBufferTimer();
    if (this.active) {
      this.clearActiveTimers(this.active);
      this.active = null;
    }
    this.clearConnectTimer();
    this.clearReconnectTimer();
    this.clearNoticeTimer();
    this.deviceId = null;
    this.connection = 'idle';
    this.connectionError = null;
    this.authExpired = false;
    this.notice = null;
    this.disconnectPlayer();
    this.emit();
  };
}
