import { useQuery } from '@tanstack/react-query';
import { fetchQbLive } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';

/** One transaction as QuickBooks has it now: its files and what our copy does not keep. */
export function useQbLive(companyId: number, id: number) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'live', id],
    queryFn: () => fetchQbLive(companyId, id),
    staleTime: 60_000,
  });
}
