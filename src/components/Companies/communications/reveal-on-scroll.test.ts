import { describe, expect, it } from 'vitest';
import { nextVisible } from './useRevealOnScrollUp';

const base = { barHeight: 100 };

describe('nextVisible', () => {
  it('is always shown near the top', () => {
    expect(nextVisible({ ...base, visible: false, lastTop: 0, top: 80 })).toBe(true);
  });

  it('hides when scrolling down past the bar', () => {
    expect(nextVisible({ ...base, visible: true, lastTop: 500, top: 540 })).toBe(false);
  });

  it('shows again on a small upward scroll, however deep', () => {
    expect(nextVisible({ ...base, visible: false, lastTop: 9000, top: 8994 })).toBe(true);
  });

  it('ignores jitter', () => {
    expect(nextVisible({ ...base, visible: false, lastTop: 500, top: 498 })).toBe(false);
    expect(nextVisible({ ...base, visible: true, lastTop: 500, top: 502 })).toBe(true);
  });
});
