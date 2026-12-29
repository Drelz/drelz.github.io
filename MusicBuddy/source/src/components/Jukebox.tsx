import { useCallback, useEffect, useRef, useState } from 'react';
import { useQrScanner, type FacingMode } from '../hooks/useQrScanner';
import { useWakeLock } from '../hooks/useWakeLock';
import { DEFAULT_GRACE_SECONDS, MAX_GRACE_SECONDS, clampGraceSeconds, computeBufferStatus, type BufferMode } from '../lib/bufferPolicy';
import { parseSpotifyCard } from '../lib/card';
import { engine } from '../lib/engineInstance';
import { HINTS, type Language } from '../lib/hints';
import type { CardPreview, EngineSnapshot, NowPlayingView, QueuedCardView } from '../lib/playbackEngine';
import {
  loadBufferMode,
  loadFacingMode,
  loadGraceSeconds,
  loadLanguage,
  saveBufferMode,
  saveFacingMode,
  saveGraceSeconds,
  saveLanguage,
} from '../lib/preferences';
import { isTripleTap, recordTap } from '../lib/tripleTap';

const DETECT_DELAY_MS = 5000;
const CAMERA_ERROR_RETURN_MS = 3000;

interface PendingScan {
  text: string;
  firstSeenAt: number;
}

interface RunSettings {
  facingMode: FacingMode;
  language: Language;
  bufferMode: BufferMode;
  graceSeconds: number;
}

function graceHelp(mode: BufferMode, graceSeconds: number): string {
  if (graceSeconds <= 0) return 'No grace timer: new cards can be queued at any time.';
  const unit = graceSeconds === 1 ? 'second' : 'seconds';
  return mode === 'start'
    ? `New cards can be queued after the first ${graceSeconds} ${unit} of a song.`
    : `New cards can be queued in the last ${graceSeconds} ${unit} of a song.`;
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function QrGlyph() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="3" />
      <rect x="10" y="10" width="6" height="6" fill="currentColor" />
      <rect x="34" y="4" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="3" />
      <rect x="40" y="10" width="6" height="6" fill="currentColor" />
      <rect x="4" y="34" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="3" />
      <rect x="10" y="40" width="6" height="6" fill="currentColor" />
      <rect x="32" y="32" width="6" height="6" fill="currentColor" />
      <rect x="44" y="32" width="8" height="8" fill="currentColor" />
      <rect x="32" y="44" width="8" height="8" fill="currentColor" />
      <rect x="46" y="46" width="6" height="6" fill="currentColor" />
    </svg>
  );
}

function PendingScanCard({
  pending,
  preview,
}: {
  pending: PendingScan;
  preview: CardPreview | null;
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 200);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, DETECT_DELAY_MS - (Date.now() - pending.firstSeenAt));
  const seconds = Math.ceil(remainingMs / 1000);
  const progress = Math.min(100, ((DETECT_DELAY_MS - remainingMs) / DETECT_DELAY_MS) * 100);
  const parsed = parseSpotifyCard(pending.text);
  const kindLabel = parsed.ok
    ? `Spotify ${parsed.kind}`
    : parsed.reason === 'unsupported'
      ? `Unsupported Spotify ${parsed.spotifyKind ?? 'link'}`
      : 'Unrecognized link';

  return (
    <section className="card pending-card" aria-label="Card detected">
      {preview ? (
        <div className="pending-info">
          <div className="art">
            {preview.imageUrl ? (
              <img src={preview.imageUrl} alt="" />
            ) : (
              <span className="art-placeholder">♫</span>
            )}
          </div>
          <div className="now-meta">
            <div className="now-labels">
              <span className="badge">CARD DETECTED</span>
              <span className="pending-timer">{seconds}s</span>
            </div>
            <div className="now-title" title={preview.title}>{preview.title}</div>
            <div className="now-subtitle" title={preview.subtitle}>
              {preview.subtitle}
              {preview.kind === 'album' && preview.trackCount > 0 ? ` · ${preview.trackCount} tracks` : ''}
            </div>
          </div>
        </div>
      ) : (
        <div className="pending-top">
          <span className="badge">CARD DETECTED</span>
          <span className="pending-timer">{seconds}s</span>
        </div>
      )}
      {!preview && <div className="pending-kind">{kindLabel}</div>}
      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </section>
  );
}

function NowPlayingCard({
  view,
  pendingKind,
  bufferMode,
  graceSeconds,
  hints,
}: {
  view: NowPlayingView;
  pendingKind: EngineSnapshot['pendingKind'];
  bufferMode: BufferMode;
  graceSeconds: number;
  hints: (typeof HINTS)[Language];
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (view.status !== 'playing') return;
    const id = window.setInterval(() => setTick((value) => value + 1), 500);
    return () => window.clearInterval(id);
  }, [view.status]);

  const elapsed = view.status === 'playing' ? Math.max(0, Date.now() - view.updatedAt) : 0;
  const position = Math.min(view.durationMs || 0, view.positionMs + elapsed);
  const progress = view.durationMs > 0 ? Math.min(100, (position / view.durationMs) * 100) : 0;
  const buffer = computeBufferStatus(bufferMode, position, view.durationMs, graceSeconds * 1000);
  const waitHint = buffer.accepting
    ? null
    : buffer.waitMs > 0
      ? hints.newCardsIn(Math.ceil(buffer.waitMs / 1000))
      : hints.lastSeconds(graceSeconds);
  const statusLabel =
    view.status === 'starting'
      ? 'Starting…'
      : view.status === 'paused'
        ? 'Paused'
        : view.status === 'finishing'
          ? 'Finishing…'
          : 'Playing';

  return (
    <section className="card now-card" aria-label="Now playing">
      <div className="now-top">
        <div className="art">
          {view.imageUrl ? (
            <img src={view.imageUrl} alt="" />
          ) : (
            <span className="art-placeholder">♫</span>
          )}
        </div>
        <div className="now-meta">
          <div className="now-labels">
            <span className="badge">{view.kind === 'album' ? 'ALBUM' : 'TRACK'}</span>
            <span className={`status status-${view.status}`}>{statusLabel}</span>
          </div>
          <div className="now-title" title={view.title}>{view.title}</div>
          <div className="now-subtitle" title={view.subtitle}>{view.subtitle}</div>
        </div>
      </div>

      {view.kind === 'album' && (
        <div className="now-trackline">
          <span>{view.trackIndex + 1}/{view.trackCount} · {view.trackTitle}</span>
          <span className="now-artists">{view.trackArtists}</span>
        </div>
      )}

      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="progress-times">
        <span>{formatTime(position)}</span>
        <span>{formatTime(view.durationMs)}</span>
      </div>

      {waitHint && <div className="buffer-hint">{waitHint}</div>}
      {pendingKind && <div className="loading-next">Loading the next {pendingKind} card…</div>}
    </section>
  );
}

function QueuedCard({ queued }: { queued: QueuedCardView }) {
  return (
    <section className="card queued-card" aria-label="Up next">
      <div className="now-top">
        <div className="art">
          {queued.imageUrl ? (
            <img src={queued.imageUrl} alt="" />
          ) : (
            <span className="art-placeholder">♫</span>
          )}
        </div>
        <div className="now-meta">
          <div className="now-labels">
            <span className="badge">UP NEXT</span>
          </div>
          <div className="now-title" title={queued.title}>{queued.title}</div>
          <div className="now-subtitle" title={queued.subtitle}>{queued.subtitle}</div>
        </div>
      </div>
    </section>
  );
}

export function Jukebox({
  snapshot,
  onLogout,
}: {
  snapshot: EngineSnapshot;
  onLogout: () => void;
}) {
  const [scanning, setScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<FacingMode>(loadFacingMode);
  const [language, setLanguage] = useState<Language>(loadLanguage);
  const [bufferMode, setBufferMode] = useState<BufferMode>(loadBufferMode);
  const [graceSeconds, setGraceSeconds] = useState<number>(loadGraceSeconds);
  const [graceInput, setGraceInput] = useState<string>(() => String(loadGraceSeconds()));
  const [runSettings, setRunSettings] = useState<RunSettings | null>(null);
  const [pendingScan, setPendingScan] = useState<PendingScan | null>(null);
  const [preview, setPreview] = useState<CardPreview | null>(null);
  const [scanGlow, setScanGlow] = useState(false);
  const tapsRef = useRef<number[]>([]);
  const lockedRun = scanning ? runSettings : null;
  const running = scanning && lockedRun !== null;
  const cameraActive = running && snapshot.connection === 'ready' && !snapshot.authExpired;
  // Settings are snapshotted on Start and cannot change for the rest of the run.
  const activeFacingModeSetting = lockedRun?.facingMode ?? facingMode;
  const activeLanguage = lockedRun?.language ?? language;
  const activeBufferMode = lockedRun?.bufferMode ?? bufferMode;
  const activeGraceSeconds = lockedRun?.graceSeconds ?? graceSeconds;
  const cameraScanningAllowed = snapshot.bufferOpen && engine.canScanCard() && !pendingScan;
  const hints = HINTS[activeLanguage];

  const {
    videoRef,
    error: cameraError,
    notice: cameraNotice,
    activeFacingMode,
  } = useQrScanner(
    cameraActive,
    activeFacingModeSetting,
    (text) => {
      // Ignore scans while the grace timer blocks cards (or a start is in progress).
      if (!engine.canScanCard()) return;
      // Replaces any pending card and restarts the 5-second countdown.
      setPendingScan({ text, firstSeenAt: Date.now() });
      setScanGlow(true);
      window.setTimeout(() => setScanGlow(false), 1000);
    },
  );
  useWakeLock(cameraActive);

  const pendingText = pendingScan?.text ?? null;
  useEffect(() => {
    if (!pendingText) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreview(null);
    void engine.previewCard(pendingText).then((result) => {
      if (!cancelled) setPreview(result);
    });
    return () => {
      cancelled = true;
    };
  }, [pendingText]);

  const processScan = useCallback((text: string) => {
    setPendingScan(null);
    setScanGlow(true);
    window.setTimeout(() => setScanGlow(false), 1000);
    void engine.handleCardText(text);
  }, []);

  useEffect(() => {
    if (!pendingScan) return;
    const remaining = Math.max(0, DETECT_DELAY_MS - (Date.now() - pendingScan.firstSeenAt));
    const id = window.setTimeout(() => processScan(pendingScan.text), remaining);
    return () => window.clearTimeout(id);
  }, [pendingScan, processScan]);

  useEffect(() => {
    if (!cameraActive) setPendingScan(null);
  }, [cameraActive]);

  // No buttons on the camera screen: if the camera fails, end the run and return
  // to setup so an adult can pick another camera and start again.
  useEffect(() => {
    if (!scanning || !cameraError) return;
    const id = window.setTimeout(() => {
      engine.stop();
      setPendingScan(null);
      setScanning(false);
      setRunSettings(null);
    }, CAMERA_ERROR_RETURN_MS);
    return () => window.clearTimeout(id);
  }, [scanning, cameraError]);

  const handleStart = () => {
    // Must run synchronously inside the tap gesture to unlock Chrome audio.
    void engine.activateAudio();
    const locked: RunSettings = { facingMode, language, bufferMode, graceSeconds };
    engine.setBufferSettings(locked.bufferMode, locked.graceSeconds);
    tapsRef.current = [];
    setPendingScan(null);
    setRunSettings(locked);
    setScanning(true);
  };

  const handleExit = () => {
    tapsRef.current = [];
    setPendingScan(null);
    engine.stop();
    setScanning(false);
    setRunSettings(null);
  };

  const handleBrandTap = () => {
    tapsRef.current = recordTap(tapsRef.current, Date.now());
    if (isTripleTap(tapsRef.current)) handleExit();
  };

  const handleSelectCamera = (mode: FacingMode) => {
    if (scanning) return;
    setFacingMode(mode);
    saveFacingMode(mode);
  };

  const handleSelectLanguage = (next: Language) => {
    if (scanning) return;
    setLanguage(next);
    saveLanguage(next);
  };

  const handleSelectBufferMode = (next: BufferMode) => {
    if (scanning) return;
    setBufferMode(next);
    saveBufferMode(next);
  };

  const handleGraceInputChange = (raw: string) => {
    if (scanning) return;
    setGraceInput(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const next = clampGraceSeconds(parsed);
    setGraceSeconds(next);
    saveGraceSeconds(next);
  };

  const handleGraceInputBlur = () => {
    if (scanning) return;
    const parsed = graceInput.trim() === '' ? DEFAULT_GRACE_SECONDS : Number(graceInput);
    const next = clampGraceSeconds(parsed);
    setGraceSeconds(next);
    setGraceInput(String(next));
    saveGraceSeconds(next);
  };

  return (
    <div className="shell">
      <header className="topbar">
        {scanning ? (
          <button type="button" className="brand brand-exit" onClick={handleBrandTap}>
            MusicBuddy
          </button>
        ) : (
          <div className="brand">MusicBuddy</div>
        )}
      </header>

      <main className="main">
        {snapshot.notice && (
          <div className={`notice notice-${snapshot.notice.tone}`} role="status">
            {snapshot.notice.text}
          </div>
        )}

        <section className={`card camera-card ${scanning ? 'camera-live' : ''} ${scanGlow ? 'scan-glow' : ''}`}>
          {!scanning ? (
            <div className="start-panel">
              <div className="qr-icon"><QrGlyph /></div>
              <h1>Scan a card, play a song</h1>
              <p>
                Point your camera at a Spotify track or album QR code. The music plays on this phone
                and stops by itself at the end.
              </p>
              {cameraError && (
                <div className="notice notice-error camera-error-notice" role="alert">
                  <strong>{cameraError.title}</strong>
                  <span>{cameraError.message}</span>
                </div>
              )}
              <div className="setup-controls">
                <div className="setup-row">
                  <span className="setup-label">Camera</span>
                  <div className="segmented" role="group" aria-label="Camera">
                    <button
                      type="button"
                      aria-pressed={facingMode === 'environment'}
                      className={facingMode === 'environment' ? 'active' : ''}
                      onClick={() => handleSelectCamera('environment')}
                    >
                      Rear
                    </button>
                    <button
                      type="button"
                      aria-pressed={facingMode === 'user'}
                      className={facingMode === 'user' ? 'active' : ''}
                      onClick={() => handleSelectCamera('user')}
                    >
                      Front
                    </button>
                  </div>
                </div>
                <div className="setup-row">
                  <span className="setup-label">Language</span>
                  <div className="segmented" role="group" aria-label="Language">
                    <button
                      type="button"
                      aria-pressed={language === 'en'}
                      className={language === 'en' ? 'active' : ''}
                      onClick={() => handleSelectLanguage('en')}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      aria-pressed={language === 'da'}
                      className={language === 'da' ? 'active' : ''}
                      onClick={() => handleSelectLanguage('da')}
                    >
                      Dansk
                    </button>
                  </div>
                </div>
                <div className="setup-row">
                  <span className="setup-label">Grace mode</span>
                  <div className="segmented" role="group" aria-label="Grace mode">
                    <button
                      type="button"
                      aria-pressed={bufferMode === 'start'}
                      className={bufferMode === 'start' ? 'active' : ''}
                      onClick={() => handleSelectBufferMode('start')}
                    >
                      Start
                    </button>
                    <button
                      type="button"
                      aria-pressed={bufferMode === 'end'}
                      className={bufferMode === 'end' ? 'active' : ''}
                      onClick={() => handleSelectBufferMode('end')}
                    >
                      End
                    </button>
                  </div>
                </div>
                <div className="setup-row">
                  <label className="setup-label" htmlFor="grace-seconds">Grace duration</label>
                  <div className="seconds-input">
                    <input
                      id="grace-seconds"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={MAX_GRACE_SECONDS}
                      step={5}
                      value={graceInput}
                      disabled={scanning}
                      onChange={(event) => handleGraceInputChange(event.target.value)}
                      onBlur={handleGraceInputBlur}
                    />
                    <span>sec</span>
                  </div>
                </div>
                <div className="setup-help">{graceHelp(bufferMode, graceSeconds)}</div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-large"
                onClick={handleStart}
                disabled={snapshot.connection !== 'ready'}
              >
                Start
              </button>
              <div className="start-hint">Track and album codes only</div>
              <button type="button" className="link-btn logout-row" onClick={onLogout}>Log out</button>
            </div>
          ) : (
            <>
              <div className="video-wrap">
                <video
                  ref={videoRef}
                  className={`camera-video ${activeFacingMode === 'user' ? 'mirrored' : ''}`}
                  muted
                  playsInline
                  autoPlay
                />
                <div className="scan-frame" aria-hidden="true">
                  <span className="corner tl" />
                  <span className="corner tr" />
                  <span className="corner bl" />
                  <span className="corner br" />
                </div>
                {cameraError && (
                  <div className="camera-error-overlay">
                    <div className="camera-error-card">
                      <div className="camera-error-title">{cameraError.title}</div>
                      <p>{cameraError.message}</p>
                    </div>
                  </div>
                )}
                {scanning && snapshot.bufferOpen === false && !pendingScan && (
                  <div className="camera-block-overlay" role="status" aria-label="Card scanning paused">
                    <div className="camera-block-sign" aria-hidden="true">⊘</div>
                    <strong>Scanning paused</strong>
                    {snapshot.bufferWaitMs > 0 && (
                      <span>New cards in about {Math.ceil(snapshot.bufferWaitMs / 1000)}s</span>
                    )}
                  </div>
                )}
              </div>
              <div className="camera-caption">
                <span className="camera-status">
                  <span className={`live-dot ${cameraScanningAllowed ? '' : 'live-dot-blocked'}`} aria-hidden="true" />
                  <span className="camera-status-text">
                    {cameraNotice ??
                      (cameraError
                        ? 'Camera paused'
                        : pendingScan
                          ? hints.cardDetected
                          : !snapshot.bufferOpen
                            ? 'Scanning paused — grace window closed'
                            : hints.focusCard)}
                  </span>
                </span>
              </div>
            </>
          )}
        </section>

        {scanning && pendingScan && (
          <PendingScanCard pending={pendingScan} preview={preview} />
        )}

        {scanning && snapshot.nowPlaying && (
          <NowPlayingCard
            view={snapshot.nowPlaying}
            pendingKind={snapshot.pendingKind}
            bufferMode={activeBufferMode}
            graceSeconds={activeGraceSeconds}
            hints={hints}
          />
        )}

        {scanning && snapshot.queued && <QueuedCard queued={snapshot.queued} />}

        {scanning && !snapshot.nowPlaying && snapshot.pendingKind && (
          <div className="card empty-card">Loading that {snapshot.pendingKind} card…</div>
        )}
      </main>
    </div>
  );
}
