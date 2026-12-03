import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchNamesPage, fetchPayeesPage, type PayeeFilter } from '@/api/customerNames';
import { fetchItemsPage } from '@/api/customerRules';

/**
 * 2026-12-01 (user: "search bar and infinite scrolling server side under names and receipt
 * items"): the Rules tab's two lists, one page at a time, searched on the customer API.
 * Keyed under `customer-names-full` / `customer-rules`, so every existing invalidation of
 * those (rule changes, merges, "Sync from QuickBooks") refetches the loaded pages.
 */
export function useNamesPages(companyId: number, q: string, enabled = true) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['customer-names-full', companyId, 'page', q],
    queryFn: ({ pageParam }) => fetchNamesPage(token!, companyId, q, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last?.nextOffset ?? undefined,
    placeholderData: keepPreviousData,
    enabled: !!token && !!companyId && enabled,
    staleTime: 30_000,
  });
}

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
