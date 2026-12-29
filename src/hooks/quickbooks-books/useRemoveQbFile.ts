import { removeQbFile } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

/** Request #76: off the transaction, here and in QuickBooks. */
export const useRemoveQbFile = (companyId: number) =>
  useQbMutation(companyId, (d: { transactionId: number; key: string }) =>
    removeQbFile(companyId, d.transactionId, d.key),
  );
