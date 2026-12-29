import { useQuery } from '@tanstack/react-query';
import { fetchQbReceipt } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';
import { isWorking } from './useQbReceipts';

export function useQbReceipt(companyId: number, id: number) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'receipts', id],
    queryFn: () => fetchQbReceipt(companyId, id),
    refetchInterval: (q) => (q.state.data && isWorking(q.state.data.status) ? 3000 : false),
  });
}
