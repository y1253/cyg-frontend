import { setQbReceiptAccount } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const useSetQbReceiptAccount = (companyId: number) =>
  useQbMutation(companyId, (id: string | null) => setQbReceiptAccount(companyId, id));
