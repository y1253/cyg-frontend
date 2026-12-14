import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useRevealOnScrollUp } from './useRevealOnScrollUp';

/**
 * A bar pinned to the top of the company page's scroll box (`CompanyDetailPage`'s
 * `contentRef`, padding `px-4 py-4 sm:px-6 sm:py-5`). The negative side margins mirror
 * that padding so the bar bleeds edge to edge and nothing scrolls past beside it.
 * `top-0` = the scroll box's top EDGE (sticky ignores the box's padding).
 *
 * No negative top margin on purpose: a ringing-call banner can sit above it, and pulling
 * the bar up would cover it.
 *
 * - `autoHide` (the inbox's folder + search bar): hides while scrolling down, comes back
 *   on any upward scroll.
 * - otherwise (a message's Back bar): always frozen at the top.
 */
export function StickyCommsBar({
  children,
  autoHide = false,
  className,
}: {
  children: ReactNode;
  autoHide?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useRevealOnScrollUp(ref, autoHide);

  return (
    <div
      ref={ref}
      className={cn(
        'sticky top-0 z-20 -mx-4 px-4 pt-2 sm:-mx-6 sm:px-6 bg-background/95 backdrop-blur-sm',
        autoHide && 'transition-transform duration-200 will-change-transform',
        autoHide && !visible && '-translate-y-full pointer-events-none',
        className,
      )}
    >
      {children}
    </div>
  );
}
