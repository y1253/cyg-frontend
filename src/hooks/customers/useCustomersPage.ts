import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCustomersPage, type CustomerSort } from '@/api/customers';

/** The Customers list, 30 at a time, searched + sorted on the server (ADMIN only). */
export function useCustomersPage(q: string, sort: CustomerSort) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: ['customers', 'page', q.trim(), sort],
    queryFn: ({ pageParam }) => fetchCustomersPage(token!, { offset: pageParam, q, sort }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!token,
    // Ride out an API restart (a deploy takes ~10-15s): 1s, 2s, 4s, 8s.
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });
}
