import { describe, it, expect } from 'vitest';
import { freshGuard, guardTripped, MAX_FETCHES, nextGuard, type FillGuard } from './fill-guard';

const fire = (g: FillGuard, loadedPages: number, over: { intersecting?: boolean; busy?: boolean } = {}) =>
  nextGuard(g, { intersecting: true, busy: false, loadedPages, ...over });

describe('nextGuard', () => {
  it('loads on the first fire', () => {
    const r = fire(freshGuard(), 1);
    expect(r.load).toBe(true);
    expect(r.guard.fetches).toBe(1);
  });

  it('a page that matched no rows is still progress (pages, not rows)', () => {
    let g = freshGuard();
    for (let pages = 1; pages <= 5; pages++) {
      const r = fire(g, pages);
      expect(r.load).toBe(true);
      g = r.guard;
    }
    expect(g.stalls).toBe(0);
  });

  it('stops after two fires with no new page', () => {
    let g = fire(freshGuard(), 3).guard;
    let r = fire(g, 3);
    expect(r.load).toBe(true);
    g = r.guard;
    r = fire(g, 3);
    expect(r.load).toBe(false);
    expect(guardTripped(r.guard)).toBe(true);
  });

  it('caps a burst while the sentinel stays in view', () => {
    let g = freshGuard();
    let loads = 0;
    for (let pages = 1; pages <= MAX_FETCHES + 5; pages++) {
      const r = fire(g, pages);
      if (r.load) loads++;
      g = r.guard;
    }
    expect(loads).toBe(MAX_FETCHES);
    expect(guardTripped(g)).toBe(true);
  });

  it('a new scroll (sentinel left the view) starts a new burst', () => {
    let g: FillGuard = { lastPages: 20, stalls: 0, fetches: MAX_FETCHES };
    expect(fire(g, 21).load).toBe(false);
    g = fire(g, 21, { intersecting: false }).guard;
    expect(g).toEqual(freshGuard());
    expect(fire(g, 21).load).toBe(true);
  });

  it('counts nothing while a page is on its way', () => {
    const g = fire(freshGuard(), 1).guard;
    const r = fire(g, 1, { busy: true });
    expect(r.load).toBe(false);
    expect(r.guard).toBe(g);
  });
});
