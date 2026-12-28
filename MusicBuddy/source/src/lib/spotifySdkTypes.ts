export interface SpotifyImage {
  url: string;
  height?: number | null;
  width?: number | null;
}

export interface SpotifyArtist {
  name: string;
  uri?: string;
}

export interface SpotifyAlbum {
  name: string;
  uri?: string;
  images: SpotifyImage[];
}

export interface SpotifyTrack {
  id: string | null;
  uri: string;
  name: string;
  duration_ms: number;
  artists: SpotifyArtist[];
  album: SpotifyAlbum;
  type?: string;
}

export interface SpotifyPlaybackState {
  context: { uri: string | null; metadata?: Record<string, string> } | null;
  disallows: Record<string, boolean>;
  paused: boolean;
  position: number;
  duration: number;
  repeat_mode?: number;
  shuffle?: boolean;
  track_window: {
    current_track: SpotifyTrack;
    previous_tracks: SpotifyTrack[];
    next_tracks: SpotifyTrack[];
  };
}

export interface SpotifyPlayerInit {
  name: string;
  getOAuthToken: (callback: (token: string) => void) => void;
  volume?: number;
}

export interface SpotifyPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: 'ready', cb: (payload: { device_id: string }) => void): boolean;
  addListener(event: 'not_ready', cb: (payload: { device_id: string }) => void): boolean;
  addListener(
    event: 'player_state_changed',
    cb: (state: SpotifyPlaybackState | null) => void,
  ): boolean;
  addListener(event: 'autoplay_failed', cb: () => void): boolean;
  addListener(
    event: 'initialization_error' | 'authentication_error' | 'account_error' | 'playback_error',
    cb: (payload: { message: string }) => void,
  ): boolean;
  addListener(event: string, cb: (...args: unknown[]) => void): boolean;
  removeListener(event: string, cb?: (...args: unknown[]) => void): boolean;
  getCurrentState(): Promise<SpotifyPlaybackState | null>;
  activateElement(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  setVolume?(volume: number): Promise<void>;
}

export interface SpotifyNamespace {
  Player: new (options: SpotifyPlayerInit) => SpotifyPlayer;
}
