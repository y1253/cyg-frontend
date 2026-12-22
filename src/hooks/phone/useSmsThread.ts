import { useBackstop } from '@/lib/realtime-status';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchSmsThread, type SmsItem } from '@/api/phone';

/**
 * The SMS conversation with one number, oldest first.
 *
 * 2026-12-18 (request #12, "as more texts come in, old ones disappear"): paged. The server
 * answers the newest 100 and `nextCursor` for the ones before; `loadOlder` adds a page ABOVE.
 * It used to be the newest 200 only, refreshed by the poll — every new text pushed the
 * oldest one out of reach.
 */
export function useSmsThread(
  companyId: number,
  peer: string | null,
  active: boolean = true,
) {
  const { token } = useAuth();
  // The realtime channel announces changes; this poll is only the backstop.
  const pollMs = useBackstop(15000);
  const query = useInfiniteQuery({
    queryKey: ['sms-thread', companyId, peer ?? ''],
    queryFn: ({ pageParam }) => fetchSmsThread(token!, companyId, peer!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.hasMore && last.nextCursor ? last.nextCursor : undefined),
    enabled: !!token && !!companyId && !!peer,
    // Matches the chat thread: a reply from the other side should appear without a
    // manual refresh, but only while the user is actually looking at it.
    refetchInterval: active ? pollMs : false,
  });

  const pages = query.data?.pages ?? [];
  // Pages come newest first; each page is oldest first inside. Older pages go on top.
  const messages: SmsItem[] = [];
  const seen = new Set<string>();
  for (const page of [...pages].reverse()) {
    for (const m of page.messages) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      messages.push(m);
    }
  }
  const first = pages[0];
  return {
    data: first ? { messages, peer: first.peer, supportNumber: first.supportNumber } : undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasOlder: query.hasNextPage,
    loadingOlder: query.isFetchingNextPage,
    loadOlder: query.fetchNextPage,
  };
}
