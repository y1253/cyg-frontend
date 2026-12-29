import { attachQbFiles } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

export const useAttachQbFiles = (companyId: number, transactionId: number) =>
  useQbMutation(companyId, (files: File[]) => attachQbFiles(companyId, transactionId, files));
