/**
 * The runaway guard for the inbox's infinite-scroll auto-fill.
 *
 * The observer re-fires while the bottom sentinel stays inside its rootMargin, so a
 * pinning source whose pages reveal nothing (or a source that cannot move) could spin.
 * The guard stops a BURST after `MAX_FETCHES` pages, or after `MAX_STALLS` fires in a
 * row with no new page.
 *
 * Queue bug #1 ("I can only view the emails until a certain date") was this guard
 * stopping for good:
 *  - it counted ROWS, so a searched chat page that matched nothing (the cursor still
 *    moved on) read as a stall, and two of those ended the scroll;
 *  - the burst cap reset only when the clamp released completely, which almost never
 *    happens with several sources, so after ~12 pages scrolling loaded nothing ever again.
 * Now progress is counted in PAGES, and a burst ends when the sentinel leaves the view —
 * the next scroll is a new burst. A guard that still trips shows a "Load older" button.
 */
export interface FillGuard {
  /** Pages loaded across every source at the last fire; -1 = fresh. */
  lastPages: number;
  stalls: number;
  fetches: number;
}

export const MAX_STALLS = 2;
export const MAX_FETCHES = 12;

export const freshGuard = (): FillGuard => ({ lastPages: -1, stalls: 0, fetches: 0 });

export function guardTripped(g: FillGuard): boolean {
  return g.stalls >= MAX_STALLS || g.fetches >= MAX_FETCHES;
}

/**
 * One observer fire → the next guard, and whether to load a page now.
 * `busy` = a page is already on its way: nothing is counted (the observer is re-made,
 * and so re-fires, every time a source starts or stops fetching).
 */
export function nextGuard(
  g: FillGuard,
  fire: { intersecting: boolean; loadedPages: number; busy: boolean },
): { guard: FillGuard; load: boolean } {
  if (!fire.intersecting) return { guard: freshGuard(), load: false };
  if (fire.busy) return { guard: g, load: false };
  const stalls = fire.loadedPages !== g.lastPages ? 0 : g.stalls + 1;
  const next = { lastPages: fire.loadedPages, stalls, fetches: g.fetches };
  if (guardTripped(next)) return { guard: next, load: false };
  return { guard: { ...next, fetches: next.fetches + 1 }, load: true };
}
