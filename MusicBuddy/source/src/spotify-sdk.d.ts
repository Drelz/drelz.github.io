import type { SpotifyNamespace } from './lib/spotifySdkTypes';

export {};

declare global {
  interface Window {
    Spotify?: SpotifyNamespace;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}
