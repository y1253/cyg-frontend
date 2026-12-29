import { addQbReceipts } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const useAddQbReceipts = (companyId: number) =>
  useQbMutation(companyId, (files: File[]) => addQbReceipts(companyId, files));
