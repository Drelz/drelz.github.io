import { describe, expect, it } from 'vitest';
import { QR_ABSENCE_CLEAR_MS, updateQrPresence } from './qrLatch';

const CODE = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
const OTHER = 'https://open.spotify.com/album/1DFixLWuPvk3daFJTSNsFw';

describe('updateQrPresence', () => {
  it('detects a code once while it stays in view', () => {
    const first = updateQrPresence(null, CODE, 1000);
    expect(first.detected).toBe(CODE);
    expect(first.presence).toEqual({ text: CODE, lastSeenAt: 1000 });

    const held = updateQrPresence(first.presence, CODE, 3000);
    expect(held.detected).toBeNull();
    expect(held.presence?.lastSeenAt).toBe(3000);

    // A brief decode miss should not re-arm the same card.
    const flicker = updateQrPresence(held.presence, null, 3000 + QR_ABSENCE_CLEAR_MS - 100);
    expect(flicker.detected).toBeNull();
    expect(flicker.presence?.text).toBe(CODE);
  });

  it('allows rescanning the same card after it leaves the frame', () => {
    const first = updateQrPresence(null, CODE, 1000);
    const cleared = updateQrPresence(first.presence, null, 1000 + QR_ABSENCE_CLEAR_MS);
    expect(cleared.presence).toBeNull();

    const again = updateQrPresence(cleared.presence, CODE, 2000);
    expect(again.detected).toBe(CODE);
  });

  it('switches immediately to a different code', () => {
    const first = updateQrPresence(null, CODE, 1000);
    const next = updateQrPresence(first.presence, OTHER, 1160);
    expect(next.detected).toBe(OTHER);
    expect(next.presence?.text).toBe(OTHER);
  });
});
