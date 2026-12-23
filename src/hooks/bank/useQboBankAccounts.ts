import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchQboBankAccounts } from '@/api/bankFeeds';
import { qboAccountsKey } from '@/hooks/bank/bankFeeds';

/** Request #46: QuickBooks' Bank / Credit Card accounts (ADMIN only — it reads QuickBooks). */
export function useQboBankAccounts(companyId: number, enabled: boolean) {
  const { token } = useAuth();
  return useQuery({
    queryKey: qboAccountsKey(companyId),
    queryFn: () => fetchQboBankAccounts(token!, companyId),
    enabled: !!token && enabled,
    staleTime: 60_000,
  });
}
