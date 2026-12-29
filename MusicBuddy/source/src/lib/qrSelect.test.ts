import { describe, expect, it } from 'vitest';
import { CARD_DOMINANCE_RATIO, selectQrCard, type QrCandidate, type QrPosition } from './qrSelect';

const CARD_A = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
const CARD_B = 'https://open.spotify.com/album/1DFixLWuPvk3daFJTSNsFw';

function box(x: number, y: number, size: number): QrPosition {
  return {
    topLeft: { x, y },
    topRight: { x: x + size, y },
    bottomRight: { x: x + size, y: y + size },
    bottomLeft: { x, y: y + size },
  };
}

function candidate(text: string, x: number, y: number, size: number): QrCandidate {
  return { text, position: box(x, y, size) };
}

describe('selectQrCard', () => {
  it('returns null when no cards are in frame', () => {
    expect(selectQrCard([], 640, 480)).toBeNull();
  });

  it('chooses a single card', () => {
    expect(selectQrCard([candidate(CARD_A, 220, 140, 200)], 640, 480)).toBe(CARD_A);
  });

  it('prefers the largest, most centered card over a smaller corner card', () => {
    const center = candidate(CARD_A, 200, 120, 240);
    const corner = candidate(CARD_B, 10, 10, 80);
    expect(selectQrCard([corner, center], 640, 480)).toBe(CARD_A);
  });

  it('ignores ambiguous cards of similar size and position', () => {
    const left = candidate(CARD_A, 80, 140, 200);
    const right = candidate(CARD_B, 360, 140, 200);
    expect(selectQrCard([left, right], 640, 480)).toBeNull();
  });

  it('only picks a clear winner by the dominance ratio', () => {
    const big = candidate(CARD_A, 220, 100, 280);
    const small = candidate(CARD_B, 20, 20, 200);
    const bigScore = (280 * 280) * (0.4 + 0.6 * 1);
    const smallDist = Math.hypot(120 - 320, 120 - 240);
    const smallScore = (200 * 200) * (0.4 + 0.6 * Math.max(0, 1 - smallDist / Math.hypot(640, 480) / 2));
    expect(bigScore / smallScore).toBeGreaterThan(CARD_DOMINANCE_RATIO);
    expect(selectQrCard([small, big], 640, 480)).toBe(CARD_A);
  });

  it('deduplicates repeated detections of the same card', () => {
    const first = candidate(CARD_A, 100, 100, 100);
    const second = candidate(CARD_A, 220, 140, 200);
    expect(selectQrCard([first, second, candidate(CARD_B, 0, 0, 60)], 640, 480)).toBe(CARD_A);
  });
});
