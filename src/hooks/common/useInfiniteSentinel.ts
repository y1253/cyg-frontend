import { useEffect, useState } from 'react';

/**
 * 2026-12-01: infinite scrolling — put the returned ref on the list's last element and the
 * next page loads as it nears the screen (the customer site's Names-tab pattern).
 */
export function useInfiniteSentinel<T extends Element>(pages: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
}) {
  const [sentinel, setSentinel] = useState<T | null>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = pages;
  useEffect(() => {
    if (!sentinel || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !isFetchingNextPage)
          void fetchNextPage();
      },
      { rootMargin: '600px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, hasNextPage, isFetchingNextPage, fetchNextPage]);
  return setSentinel;
}
