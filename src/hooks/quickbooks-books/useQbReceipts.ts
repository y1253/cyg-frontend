import { useQuery } from '@tanstack/react-query';
import { fetchQbReceipts, type QbReceiptStatus } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';

const WORKING: readonly QbReceiptStatus[] = ['PENDING', 'READING', 'POSTING'];
export const isWorking = (status: QbReceiptStatus) => WORKING.includes(status);

/** Polled while one is being read or entered. */
export function useQbReceipts(companyId: number, enabled = true) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'receipts'],
    queryFn: () => fetchQbReceipts(companyId),
    enabled,
    refetchInterval: (q) => (q.state.data?.rows.some((r) => isWorking(r.status)) ? 4000 : false),
  });
}
