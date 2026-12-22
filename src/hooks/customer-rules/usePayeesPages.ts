import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchPayeesPage, type PayeeFilter } from '@/api/customerNames';

/**
 * step8 (2026-12-03): the QuickBooks-style Names list, one page at a time. Under
 * `customer-names-full`, so every name change refetches it.
 */
export function usePayeesPages(
  companyId: number,
  q: string,
  type: PayeeFilter,
  enabled = true,
) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['customer-names-full', companyId, 'payees', q, type],
    queryFn: ({ pageParam }) => fetchPayeesPage(token!, companyId, q, type, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last?.nextOffset ?? undefined,
    placeholderData: keepPreviousData,
    enabled: !!token && !!companyId && enabled,
    staleTime: 30_000,
  });
}
