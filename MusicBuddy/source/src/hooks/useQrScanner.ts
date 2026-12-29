import { useEffect, useRef, useState } from 'react';
import { decodeQrCandidates } from '../lib/qrDecoder';
import { updateQrPresence, type QrPresence } from '../lib/qrLatch';
import { selectQrCard } from '../lib/qrSelect';

const SCAN_INTERVAL_MS = 160;
const MAX_SCAN_SIDE = 720;
const VIDEO_READY_TIMEOUT_MS = 8000;
const MAX_DECODE_FAILURES = 5;

export type FacingMode = 'environment' | 'user';

export interface CameraError {
  title: string;
  message: string;
}

export function describeCameraError(err: unknown): CameraError {
  if (err instanceof DOMException) {
    switch (err.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return {
          title: 'Camera access is blocked',
          message: 'Allow camera access for this site in Chrome (tap the lock icon in the address bar), then tap Retry.',
        };
      case 'NotFoundError':
      case 'OverconstrainedError':
        return {
          title: 'No camera found',
          message: 'This device has no usable camera.',
        };
      case 'NotReadableError':
        return {
          title: 'Camera is busy',
          message: 'Another app is using the camera. Close it, then tap Retry.',
        };
      default:
        break;
    }
  }
  return {
    title: 'Camera unavailable',
    message: 'Could not start the camera. Tap Retry.',
  };
}

export function useQrScanner(
  active: boolean,
  facingMode: FacingMode,
  onDetect: (text: string) => void,
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<CameraError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [activeFacingMode, setActiveFacingMode] = useState<FacingMode>(facingMode);
  const [notice, setNotice] = useState<string | null>(null);
  const detectRef = useRef(onDetect);
  detectRef.current = onDetect;
  const presenceRef = useRef<QrPresence | null>(null);

  useEffect(() => {
    if (!active) {
      presenceRef.current = null;
      return;
    }

    // Reset QR latching whenever the camera (re)starts, e.g. after switching cameras.
    presenceRef.current = null;
    setNotice(null);

    let cancelled = false;
    let stream: MediaStream | null = null;
    let scanTimer: number | undefined;
    let waitTimer: number | undefined;

    const clearTimers = () => {
      if (scanTimer !== undefined) window.clearTimeout(scanTimer);
      if (waitTimer !== undefined) window.clearTimeout(waitTimer);
      scanTimer = undefined;
      waitTimer = undefined;
    };

    const stopStream = () => {
      clearTimers();
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      const video = videoRef.current;
      if (video) video.srcObject = null;
    };

    const onDecoded = (text: string | null) => {
      const update = updateQrPresence(presenceRef.current, text, performance.now());
      presenceRef.current = update.presence;
      if (update.detected !== null) detectRef.current(update.detected);
    };

    const fail = (cameraError: CameraError) => {
      if (cancelled) return;
      stopStream();
      setError(cameraError);
    };

    const waitForVideo = async (video: HTMLVideoElement): Promise<boolean> => {
      const deadline = performance.now() + VIDEO_READY_TIMEOUT_MS;
      while (!cancelled && performance.now() < deadline) {
        if (video.videoWidth > 0 && video.videoHeight > 0) return true;
        await new Promise<void>((resolve) => {
          waitTimer = window.setTimeout(resolve, 100);
        });
      }
      return false;
    };

    const start = async () => {
      setError(null);
      const mediaDevices = navigator.mediaDevices;
      if (!mediaDevices?.getUserMedia) {
        fail({
          title: 'Camera unavailable here',
          message: 'Open this page over HTTPS in Chrome to use the camera.',
        });
        return;
      }

      let media: MediaStream;
      try {
        media = await mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
      } catch (err) {
        fail(describeCameraError(err));
        return;
      }

      if (cancelled) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = media;
      const actualFacingMode = media.getVideoTracks()[0]?.getSettings().facingMode;
      setActiveFacingMode(
        actualFacingMode === 'user' || actualFacingMode === 'environment'
          ? actualFacingMode
          : facingMode,
      );
      if (actualFacingMode && actualFacingMode !== facingMode) {
        setNotice('Requested camera is not available on this device.');
      }
      const video = videoRef.current;
      if (!video) {
        fail({ title: 'Camera unavailable', message: 'Could not start the camera preview. Tap Retry.' });
        return;
      }
      video.srcObject = media;
      try {
        await video.play();
      } catch {
        // Muted inline video normally autoplays; continue and see if frames arrive.
      }
      if (cancelled) {
        stopStream();
        return;
      }
      if (!(await waitForVideo(video))) {
        if (!cancelled) {
          fail({ title: 'Camera unavailable', message: 'No camera picture arrived. Tap Retry.' });
        }
        return;
      }
      if (cancelled) {
        stopStream();
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        fail({ title: 'Scanner unavailable', message: 'This browser cannot read camera frames.' });
        return;
      }

      let decodeFailures = 0;
      const tick = async () => {
        if (cancelled) return;
        const startedAt = performance.now();
        try {
          if (!document.hidden && video.videoWidth > 0 && video.videoHeight > 0) {
            const scale = Math.min(1, MAX_SCAN_SIDE / Math.max(video.videoWidth, video.videoHeight));
            const width = Math.max(1, Math.round(video.videoWidth * scale));
            const height = Math.max(1, Math.round(video.videoHeight * scale));
            if (canvas.width !== width) canvas.width = width;
            if (canvas.height !== height) canvas.height = height;
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const candidates = await decodeQrCandidates(imageData);
            const text = selectQrCard(candidates, width, height);
            decodeFailures = 0;
            if (!cancelled) onDecoded(text);
          }
        } catch {
          decodeFailures += 1;
          if (decodeFailures >= MAX_DECODE_FAILURES && !cancelled) {
            fail({
              title: 'QR reader failed to load',
              message: 'Check your internet connection, then tap Retry.',
            });
            return;
          }
        }
        if (cancelled) return;
        const wait = Math.max(0, SCAN_INTERVAL_MS - (performance.now() - startedAt));
        scanTimer = window.setTimeout(() => {
          scanTimer = undefined;
          void tick();
        }, wait);
      };

      void tick();
    };

    void start();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [active, attempt, facingMode]);

  return {
    videoRef,
    error,
    notice,
    activeFacingMode,
    retry: () => setAttempt((value) => value + 1),
  };
}
