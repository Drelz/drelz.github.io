import { describe, expect, it } from 'vitest';
import { HINTS } from './hints';
import { TRIPLE_TAP_WINDOW_MS, isTripleTap, recordTap } from './tripleTap';

describe('triple tap exit gesture', () => {
  it('triggers on three quick taps', () => {
    let taps: number[] = [];
    taps = recordTap(taps, 1000);
    taps = recordTap(taps, 1250);
    expect(isTripleTap(taps)).toBe(false);
    taps = recordTap(taps, 1500);
    expect(isTripleTap(taps)).toBe(true);
  });

  it('does not trigger when taps are too far apart', () => {
    let taps: number[] = [];
    taps = recordTap(taps, 1000);
    taps = recordTap(taps, 2500);
    taps = recordTap(taps, 4000);
    expect(isTripleTap(taps)).toBe(false);
    expect(taps).toHaveLength(1);
  });

  it('uses a rolling window of one second', () => {
    let taps: number[] = [];
    taps = recordTap(taps, 1000);
    taps = recordTap(taps, 1000 + TRIPLE_TAP_WINDOW_MS);
    taps = recordTap(taps, 1000 + 2 * TRIPLE_TAP_WINDOW_MS);
    expect(isTripleTap(taps)).toBe(false);
    expect(taps).toHaveLength(2);
  });
});

describe('hints', () => {
  it('provides the Danish focus hint', () => {
    expect(HINTS.da.focusCard).toBe('Fokuser på et kort for at starte sangen');
    expect(HINTS.en.focusCard).toBe('Focus on a card to start the song');
  });
});
