import type { SpotifyNamespace } from './spotifySdkTypes';

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
const LOAD_TIMEOUT_MS = 15000;

let loadPromise: Promise<SpotifyNamespace> | null = null;

export function loadSpotifySdk(): Promise<SpotifyNamespace> {
  if (window.Spotify) return Promise.resolve(window.Spotify);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<SpotifyNamespace>((resolve, reject) => {
    const script = document.createElement('script');
    let done = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      script.remove();
      if (window.onSpotifyWebPlaybackSDKReady === onReady) {
        window.onSpotifyWebPlaybackSDKReady = undefined;
      }
    };

    const fail = (error: Error) => {
      if (done) return;
      done = true;
      cleanup();
      loadPromise = null;
      reject(error);
    };

    const onReady = () => {
      if (done) return;
      done = true;
      cleanup();
      if (window.Spotify) resolve(window.Spotify);
      else {
        loadPromise = null;
        reject(new Error('Spotify player did not initialize.'));
      }
    };

    const timer = window.setTimeout(() => {
      fail(new Error('Timed out loading the Spotify player. Check your connection and try again.'));
    }, LOAD_TIMEOUT_MS);

    window.onSpotifyWebPlaybackSDKReady = onReady;
    script.src = SDK_URL;
    script.async = true;
    script.onerror = () => fail(new Error('Could not load the Spotify player. Check your connection and try again.'));
    document.head.appendChild(script);
  });

  return loadPromise;
}
