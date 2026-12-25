import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import type { CostRange } from '@/api/aiCosts';
import { fetchCustomerAiCalls } from '@/api/customers';

/** Every OpenAI request made for the customer, newest first, 50 at a time (ADMIN only). */
export function useCustomerAiCalls(customerId: number, q: string, range: CostRange) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['customers', customerId, 'ai-calls', q.trim(), range.from ?? '', range.to ?? ''],
    queryFn: ({ pageParam }) => fetchCustomerAiCalls(token!, customerId, { before: pageParam, q, range }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!token,
  });
}
