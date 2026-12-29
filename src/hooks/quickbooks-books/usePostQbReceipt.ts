import { postQbReceipt, type QbReceiptSave } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const usePostQbReceipt = (companyId: number, id: number) =>
  useQbMutation(companyId, (data: QbReceiptSave) => postQbReceipt(companyId, id, data));
