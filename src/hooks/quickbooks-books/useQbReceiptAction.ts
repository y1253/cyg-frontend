import { actOnQbReceipt } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const useQbReceiptAction = (companyId: number) =>
  useQbMutation(companyId, (d: { id: number; action: 'retry' | 'dismiss' }) =>
    actOnQbReceipt(companyId, d.id, d.action),
  );
