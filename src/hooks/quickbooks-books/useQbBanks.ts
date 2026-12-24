import { useQuery } from '@tanstack/react-query';
import { fetchQbBanks } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

/** The company's own bank connections. Polled while a bank is still sending its history. */
export function useQbBanks(companyId: number) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'banks'],
    queryFn: () => fetchQbBanks(companyId),
    enabled: !!companyId,
    refetchInterval: (q) =>
      q.state.data?.items.some((i) => i.syncing || (!i.historyDone && i.status === 'ACTIVE'))
        ? 15_000
        : false,
  });
}
