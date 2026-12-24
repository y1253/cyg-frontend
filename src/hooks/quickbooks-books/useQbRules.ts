import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchQbRules } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

export function useQbRules(companyId: number, q: string) {
  return useInfiniteQuery({
    queryKey: [...qbKey(companyId), 'rules', q],
    queryFn: ({ pageParam }) => fetchQbRules(companyId, q, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!companyId,
  });
}
