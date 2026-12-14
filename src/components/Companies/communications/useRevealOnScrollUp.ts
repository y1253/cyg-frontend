import { useEffect, useRef, useState, type RefObject } from 'react';

/** Movement smaller than this is treated as jitter (trackpad momentum, sub-pixel scroll). */
export const SCROLL_JITTER_PX = 4;

/**
 * The hide-on-scroll-down / show-on-scroll-up rule, pure so it can be tested.
 *
 * - Near the top (within the bar's own height) the bar is always shown.
 * - ANY upward scroll past the jitter threshold shows it, however deep the user is.
 * - A downward scroll past the threshold hides it.
 */
export function nextVisible({
  visible,
  lastTop,
  top,
  barHeight,
}: {
  visible: boolean;
  lastTop: number;
  top: number;
  barHeight: number;
}): boolean {
  if (top <= barHeight) return true;
  const delta = top - lastTop;
  if (delta <= -SCROLL_JITTER_PX) return true;
  if (delta >= SCROLL_JITTER_PX) return false;
  return visible;
}

/** The nearest ancestor that scrolls vertically (the company page's tab content box). */
function scrollParentOf(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const oy = getComputedStyle(node).overflowY;
    if (oy === 'auto' || oy === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * Whether an auto-hiding bar should be shown, driven by the scroll of its nearest
 * scrolling ancestor. Disabled (`enabled: false`) = always visible.
 *
 * While focus is inside the bar (typing in search, an open select) it stays shown, so it
 * never slides away under the cursor.
 */
export function useRevealOnScrollUp(
  barRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): boolean {
  const [visible, setVisible] = useState(true);
  const visibleRef = useRef(true);

  useEffect(() => {
    if (!enabled) return;
    const bar = barRef.current;
    const scroller = scrollParentOf(bar);
    if (!bar || !scroller) return;

    let lastTop = scroller.scrollTop;
    let frame = 0;

    const update = () => {
      frame = 0;
      const top = scroller.scrollTop;
      const focused = bar.contains(document.activeElement);
      const next = focused
        ? true
        : nextVisible({ visible: visibleRef.current, lastTop, top, barHeight: bar.offsetHeight });
      // Only advance the baseline once the move counted, so slow scrolling still adds up.
      if (Math.abs(top - lastTop) >= SCROLL_JITTER_PX || top <= bar.offsetHeight) lastTop = top;
      if (next !== visibleRef.current) {
        visibleRef.current = next;
        setVisible(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      // Start shown the next time it is enabled.
      visibleRef.current = true;
      setVisible(true);
    };
  }, [barRef, enabled]);

  return enabled ? visible : true;
}
