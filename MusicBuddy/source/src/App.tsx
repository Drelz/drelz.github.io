import { useEffect, useState, useSyncExternalStore } from 'react';
import { Jukebox } from './components/Jukebox';
import {
  beginLogin,
  clearStoredAuth,
  exchangeLoginCallback,
  getClientId,
  hasStoredAuth,
} from './lib/auth';
import { engine } from './lib/engineInstance';

type Screen =
  | { name: 'checking' }
  | { name: 'needs-config' }
  | { name: 'login'; message: string | null }
  | { name: 'expired' }
  | { name: 'player' };

function StatusScreen({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">MusicBuddy</div>
      </header>
      <main className="main center-main">
        <section className="card status-card">
          <div className="qr-icon small"><span>♫</span></div>
          <h1>{title}</h1>
          <p>{message}</p>
          {children}
        </section>
      </main>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'checking' });
  const [loginBusy, setLoginBusy] = useState(false);
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      if (!getClientId()) {
        setScreen({ name: 'needs-config' });
        return;
      }
      const callback = await exchangeLoginCallback(window.location.search);
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      }
      if (cancelled) return;

      if (callback.kind === 'error') {
        setScreen({ name: 'login', message: callback.message });
        return;
      }
      if (callback.kind === 'success' || hasStoredAuth()) {
        setScreen({ name: 'player' });
        void engine.initialize();
        return;
      }
      setScreen({ name: 'login', message: null });
    };
    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (snapshot.authExpired) setScreen({ name: 'expired' });
  }, [snapshot.authExpired]);

  useEffect(() => {
    const unlock = () => {
      void engine.activateAudio();
      if (engine.getSnapshot().nowPlaying?.status === 'paused') {
        void engine.resume();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const handleLogin = async () => {
    setLoginBusy(true);
    try {
      window.location.assign(await beginLogin());
    } catch {
      setLoginBusy(false);
      setScreen({
        name: 'login',
        message: 'Could not start Spotify sign-in. Check your connection and try again.',
      });
    }
  };

  const handleLogout = () => {
    engine.shutdown();
    clearStoredAuth();
    window.location.reload();
  };

  if (screen.name === 'checking') {
    return <StatusScreen title="MusicBuddy" message="Getting things ready…" />;
  }

  if (screen.name === 'needs-config') {
    return (
      <StatusScreen
        title="Setup needed"
        message="The Spotify client ID is missing from this build."
      />
    );
  }

  if (screen.name === 'expired') {
    return (
      <StatusScreen
        title="Session expired"
        message="Your Spotify sign-in has expired. Sign in again to keep playing cards."
      >
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={() => void handleLogin()}
          disabled={loginBusy}
        >
          {loginBusy ? 'Redirecting…' : 'Sign in with Spotify'}
        </button>
        <button type="button" className="link-btn logout-row" onClick={handleLogout}>Log out</button>
      </StatusScreen>
    );
  }

  if (screen.name === 'login') {
    return (
      <StatusScreen
        title="MusicBuddy"
        message="Sign in with your Spotify Premium account to play cards on this phone."
      >
        {screen.message && <div className="notice notice-error" role="alert">{screen.message}</div>}
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={() => void handleLogin()}
          disabled={loginBusy}
        >
          {loginBusy ? 'Redirecting…' : 'Sign in with Spotify'}
        </button>
      </StatusScreen>
    );
  }

  if (snapshot.connection === 'error') {
    return (
      <StatusScreen title="Player not connected" message={snapshot.connectionError ?? 'Could not connect to Spotify playback.'}>
        <button type="button" className="btn btn-primary btn-large" onClick={() => void engine.retryConnect()}>
          Retry
        </button>
        <button type="button" className="link-btn logout-row" onClick={handleLogout}>Log out</button>
      </StatusScreen>
    );
  }

  if (snapshot.connection !== 'ready') {
    return (
      <StatusScreen title="Connecting player" message="Starting the Spotify player on this phone…">
        <div className="spinner" aria-hidden="true" />
        <button type="button" className="link-btn logout-row" onClick={handleLogout}>Log out</button>
      </StatusScreen>
    );
  }

  return <Jukebox snapshot={snapshot} onLogout={handleLogout} />;
}
