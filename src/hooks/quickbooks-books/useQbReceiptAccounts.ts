import { useQuery } from '@tanstack/react-query';
import { fetchQbReceiptAccounts } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';

export const useQbReceiptAccounts = (companyId: number, enabled: boolean) =>
  useQuery({
    queryKey: [...qbKey(companyId), 'receipt-accounts'],
    queryFn: () => fetchQbReceiptAccounts(companyId),
    enabled,
  });
