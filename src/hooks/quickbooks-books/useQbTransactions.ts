import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { fetchQbTransactions, type QbTransactionView } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

export function useQbTransactions(companyId: number, view: QbTransactionView) {
  return useInfiniteQuery({
    queryKey: [...qbKey(companyId), 'transactions', view],
    queryFn: ({ pageParam }) => fetchQbTransactions(companyId, pageParam, view),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!companyId,
    // Another filter or order: the old rows stay until the new ones are here.
    placeholderData: keepPreviousData,
  });
}
