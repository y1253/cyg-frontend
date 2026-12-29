import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchFeatureRequests, type FeatureStatus, type FeatureType } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

const PAGE = 20;

/**
 * step12e: what customers asked for that the app does not do yet, and bugs. ADMIN only.
 * 2026-12-29: 20 at a time (infinite scroll); `queue` = only that place in the queue, searched
 * on the server. The key stays under `[...KEY, 'list']`, so every invalidation refetches the
 * loaded pages.
 */
export function useFeatureRequests(
  status: FeatureStatus | null,
  type: FeatureType | null = null,
  sort: 'queue' | null = null,
  queue: number | null = null,
) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: [...KEY, 'list', status, type, sort, queue],
    queryFn: ({ pageParam }) =>
      fetchFeatureRequests(token!, {
        status: status ?? undefined,
        type: type ?? undefined,
        sort: sort ?? undefined,
        queue: queue ?? undefined,
        offset: pageParam,
        limit: PAGE,
      }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!token,
  });
}
