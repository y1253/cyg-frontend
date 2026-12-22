import { useMediaQuery } from '@/hooks/common/useMediaQuery';

/**
 * Below Tailwind's `md` (768px) — the breakpoint at which the sidebar becomes a drawer.
 *
 * Spelled once, here, so a component cannot pick a different number than the CSS does.
 */
export function useIsPhone(): boolean {
  return useMediaQuery('(max-width: 767px)');
}
