import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchItemsPage } from '@/api/customerRules';

export function useItemsPages(companyId: number, q: string, enabled = true) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['customer-rules', companyId, 'items-page', q],
    queryFn: ({ pageParam }) => fetchItemsPage(token!, companyId, q, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last?.nextOffset ?? undefined,
    placeholderData: keepPreviousData,
    enabled: !!token && !!companyId && enabled,
    staleTime: 30_000,
  });
}
