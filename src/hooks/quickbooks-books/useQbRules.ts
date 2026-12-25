import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { fetchQbRules, type QbRuleView } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

export function useQbRules(companyId: number, view: QbRuleView) {
  return useInfiniteQuery({
    queryKey: [...qbKey(companyId), 'rules', view],
    queryFn: ({ pageParam }) => fetchQbRules(companyId, pageParam, view),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!companyId,
    placeholderData: keepPreviousData,
  });
}
