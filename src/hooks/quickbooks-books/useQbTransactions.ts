import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchQbTransactions, type QbNameRef } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

export function useQbTransactions(
  companyId: number,
  q: string,
  filter: 'failed' | null,
  under?: QbNameRef,
) {
  return useInfiniteQuery({
    queryKey: [...qbKey(companyId), 'transactions', q, filter, under?.nameId, under?.subNameId],
    queryFn: ({ pageParam }) => fetchQbTransactions(companyId, pageParam, q, filter, under),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!companyId,
  });
}
