import { describe, expect, it } from 'vitest';
import { BUFFER_MS, computeBufferStatus } from './bufferPolicy';

const TRACK_MS = 180_000;

describe('computeBufferStatus', () => {
  it('blocks the first 30 seconds in start mode, then opens', () => {
    expect(computeBufferStatus('start', 0, TRACK_MS)).toEqual({ accepting: false, waitMs: BUFFER_MS });
    expect(computeBufferStatus('start', 29_000, TRACK_MS)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('start', 30_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('start', 120_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('opens only in the last 30 seconds in end mode', () => {
    expect(computeBufferStatus('end', 0, TRACK_MS)).toEqual({ accepting: false, waitMs: 150_000 });
    expect(computeBufferStatus('end', 149_000, TRACK_MS)).toEqual({ accepting: false, waitMs: 1000 });
    expect(computeBufferStatus('end', 150_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 179_000, TRACK_MS)).toEqual({ accepting: true, waitMs: 0 });
  });

  it('handles unknown duration safely', () => {
    expect(computeBufferStatus('start', 35_000, 0)).toEqual({ accepting: true, waitMs: 0 });
    expect(computeBufferStatus('end', 35_000, 0)).toEqual({ accepting: false, waitMs: 0 });
  });
});
