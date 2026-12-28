import { useCallback, useEffect, useState } from 'react';
import { useQrScanner, type FacingMode } from '../hooks/useQrScanner';
import { useWakeLock } from '../hooks/useWakeLock';
import { parseSpotifyCard } from '../lib/card';
import { engine } from '../lib/engineInstance';
import type { CardPreview, EngineSnapshot, NowPlayingView } from '../lib/playbackEngine';

const DETECT_DELAY_MS = 7000;

interface PendingScan {
  text: string;
  firstSeenAt: number;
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

function CameraSwapGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 11a8 8 0 0 0-13.7-5.6L4 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 4v4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 13a8 8 0 0 0 13.7 5.6L20 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 20v-4h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PendingScanCard({
  pending,
  preview,
  onPlayNow,
  onCancel,
}: {
  pending: PendingScan;
  preview: CardPreview | null;
  onPlayNow: () => void;
  onCancel: () => void;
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
          <span className="pending-timer">Playing in {seconds}s…</span>
        </div>
      )}
      {!preview && <div className="pending-kind">{kindLabel}</div>}
      <div className="pending-url" title={pending.text}>{pending.text}</div>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="pending-actions">
        <button type="button" className="btn btn-primary" onClick={onPlayNow}>Play now</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}

function NowPlayingCard({
  view,
  pendingKind,
}: {
  view: NowPlayingView;
  pendingKind: EngineSnapshot['pendingKind'];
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

      {pendingKind && <div className="loading-next">Loading the next {pendingKind} card…</div>}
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
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [pendingScan, setPendingScan] = useState<PendingScan | null>(null);
  const [preview, setPreview] = useState<CardPreview | null>(null);
  const cameraActive = scanning && snapshot.connection === 'ready' && !snapshot.authExpired;

  const {
    videoRef,
    error: cameraError,
    notice: cameraNotice,
    activeFacingMode,
    retry: retryCamera,
  } = useQrScanner(
    cameraActive,
    facingMode,
    (text) => {
      setPendingScan({ text, firstSeenAt: Date.now() });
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

  const handleStart = () => {
    // Must run synchronously inside the tap gesture to unlock Chrome audio.
    void engine.activateAudio();
    setScanning(true);
  };

  const handleStop = () => {
    setPendingScan(null);
    engine.stop();
    setScanning(false);
  };

  const handleSwitchCamera = () => {
    setPendingScan(null);
    setFacingMode((mode) => (mode === 'environment' ? 'user' : 'environment'));
  };

  const cameraLabel = activeFacingMode === 'user' ? 'Front' : 'Rear';
  const switchLabel = activeFacingMode === 'user' ? 'Switch to rear camera' : 'Switch to front camera';

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">MusicBuddy</div>
        <button type="button" className="link-btn" onClick={onLogout}>Log out</button>
      </header>

      <main className="main">
        {snapshot.notice && (
          <div className={`notice notice-${snapshot.notice.tone}`} role="status">
            {snapshot.notice.text}
          </div>
        )}

        <section className={`card camera-card ${scanning ? 'camera-live' : ''}`}>
          {!scanning ? (
            <div className="start-panel">
              <div className="qr-icon"><QrGlyph /></div>
              <h1>Scan a card, play a song</h1>
              <p>
                Point your camera at a Spotify track or album QR code. The music plays on this phone
                and stops by itself at the end.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-large"
                onClick={handleStart}
                disabled={snapshot.connection !== 'ready'}
              >
                Start
              </button>
              <div className="start-hint">Track and album codes only</div>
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
                      <div className="camera-error-actions">
                        <button type="button" className="btn btn-primary" onClick={retryCamera}>
                          Retry
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => {
                            setPendingScan(null);
                            setScanning(false);
                          }}
                        >
                          Stop camera
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="camera-caption">
                <span className="camera-status">
                  <span className="live-dot" aria-hidden="true" />
                  <span className="camera-status-text">
                    {cameraNotice ??
                      (cameraError
                        ? 'Camera paused'
                        : pendingScan
                          ? 'Card detected — get ready!'
                          : 'Point the camera at a card')}
                  </span>
                </span>
                <button
                  type="button"
                  className="camera-switch"
                  onClick={handleSwitchCamera}
                  aria-label={switchLabel}
                  title={switchLabel}
                >
                  <CameraSwapGlyph />
                  <span>{cameraLabel}</span>
                </button>
              </div>
            </>
          )}
        </section>

        {scanning && pendingScan && (
          <PendingScanCard
            pending={pendingScan}
            preview={preview}
            onPlayNow={() => processScan(pendingScan.text)}
            onCancel={() => setPendingScan(null)}
          />
        )}

        {scanning && snapshot.nowPlaying && (
          <NowPlayingCard view={snapshot.nowPlaying} pendingKind={snapshot.pendingKind} />
        )}

        {scanning && !snapshot.nowPlaying && snapshot.pendingKind && (
          <div className="card empty-card">Loading that {snapshot.pendingKind} card…</div>
        )}

        {scanning && !snapshot.nowPlaying && !snapshot.pendingKind && !pendingScan && !cameraError && (
          <div className="card empty-card">
            Ready for a card. Hold the QR code inside the frame.
          </div>
        )}

        {scanning && (
          <div className="controls">
            {snapshot.nowPlaying?.status === 'paused' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  void engine.activateAudio();
                  void engine.resume();
                }}
              >
                Play
              </button>
            )}
            <button type="button" className="btn btn-stop" onClick={handleStop}>
              Stop
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
