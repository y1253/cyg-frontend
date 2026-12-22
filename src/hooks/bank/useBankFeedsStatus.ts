import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBankItems } from '@/api/bankFeeds';
import { key } from '@/hooks/bank/bankFeeds';

/** step11: the company book's bank connections. Polls while history loads or a sync runs. */
export function useBankFeedsStatus(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...key(companyId), 'items'],
    queryFn: () => fetchBankItems(token!, companyId),
    enabled: !!token && !!companyId,
    refetchInterval: (q) =>
      q.state.data?.some((i) => i.syncing || (!i.historyDone && i.status === 'ACTIVE'))
        ? 15_000
        : false,
  });
}
