import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchSupportMessages } from '@/api/aiSupport';
import { useAuth } from '@/context/AuthContext';
import { useBackstop } from '@/lib/realtime-status';

/** One conversation: the newest page first, older ones with `fetchNextPage`. */
export function useSupportMessages(companyId: number, conversationId: number) {
  const { token } = useAuth();
  const pollMs = useBackstop(15_000);
  return useInfiniteQuery({
    queryKey: ['ai-support-messages', companyId, conversationId],
    queryFn: ({ pageParam }) =>
      fetchSupportMessages(token!, companyId, conversationId, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.nextBefore ?? undefined,
    enabled: !!token,
    refetchInterval: pollMs,
  });
}
