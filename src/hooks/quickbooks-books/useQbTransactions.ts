import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchQbTransactions } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

export function useQbTransactions(companyId: number, q: string, filter: 'failed' | null) {
  return useInfiniteQuery({
    queryKey: [...qbKey(companyId), 'transactions', q, filter],
    queryFn: ({ pageParam }) => fetchQbTransactions(companyId, pageParam, q, filter),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!companyId,
  });
}
