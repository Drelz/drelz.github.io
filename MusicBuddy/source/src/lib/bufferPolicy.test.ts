import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRACE_MS,
  DEFAULT_GRACE_SECONDS,
  MAX_GRACE_SECONDS,
  clampGraceSeconds,
  computeBufferStatus,
} from './bufferPolicy';

const TRACK_MS = 180_000;

describe('computeBufferStatus', () => {
  it('blocks the first 30 seconds by default in start mode, then opens', () => {
    expect(computeBufferStatus('start', 0, TRACK_MS)).toEqual({ accepting: false, waitMs: DEFAULT_GRACE_MS });
    expect(computeBufferStatus('start', 29_000, TRACK_MS)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('start', 30_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('start', 120_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('opens only in the last 30 seconds by default in end mode', () => {
    expect(computeBufferStatus('end', 0, TRACK_MS)).toEqual({ accepting: false, waitMs: 150_000 });
    expect(computeBufferStatus('end', 149_000, TRACK_MS)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('end', 150_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 179_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('uses a configurable grace duration', () => {
    expect(computeBufferStatus('start', 9_000, TRACK_MS, 10_000)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('start', 10_000, TRACK_MS, 10_000)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 119_000, TRACK_MS, 60_000)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('end', 120_000, TRACK_MS, 60_000)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('treats a zero grace timer as no restriction', () => {
    expect(computeBufferStatus('start', 0, TRACK_MS, 0)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 0, TRACK_MS, 0)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 0, 0, 0)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('handles unknown duration safely', () => {
    expect(computeBufferStatus('start', 35_000, 0)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 35_000, 0)).toEqual({ accepting: false, waitMs: 0 });
  });
});

describe('clampGraceSeconds', () => {
  it('rounds and clamps into the supported range', () => {
    expect(DEFAULT_GRACE_SECONDS).toBe(30);
    expect(clampGraceSeconds(Number.NaN)).toBe(DEFAULT_GRACE_SECONDS);
    expect(clampGraceSeconds(-10)).toBe(0);
    expect(clampGraceSeconds(12.6)).toBe(13);
    expect(clampGraceSeconds(999)).toBe(MAX_GRACE_SECONDS);
    expect(clampGraceSeconds(45)).toBe(45);
  });
});
