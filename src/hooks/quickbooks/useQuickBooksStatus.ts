import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchQuickBooksStatus } from '@/api/quickbooks';

/** step2.md: the company's QuickBooks Online connection. */
export function useQuickBooksStatus(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['quickbooks', companyId],
    queryFn: () => fetchQuickBooksStatus(token!, companyId),
    enabled: !!token && !!companyId,
    // The realtime `qbo-import` topic refreshes it; this is the backstop while an import runs.
    refetchInterval: (q) => (q.state.data?.importStatus === 'PROCESSING' ? 5000 : false),
  });
}
