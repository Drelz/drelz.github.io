import { useEffect } from 'react';

type WakeLockSentinelLike = {
  release(): Promise<void>;
  addEventListener(type: 'release', listener: () => void): void;
};

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    let released = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async () => {
      const wakeLock = navigator.wakeLock;
      if (!wakeLock || released || sentinel) return;
      try {
        const lock = (await wakeLock.request('screen')) as WakeLockSentinelLike;
        if (released) {
          await lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        lock.addEventListener('release', () => {
          if (sentinel === lock) sentinel = null;
        });
      } catch {
        // Wake Lock is best effort.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !released && !sentinel) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) {
        const lock = sentinel;
        sentinel = null;
        void lock.release().catch(() => {});
      }
    };
  }, [active]);
}
