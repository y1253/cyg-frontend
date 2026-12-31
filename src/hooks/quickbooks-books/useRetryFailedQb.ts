import { retryFailedQb } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Tries every transaction that could not be moved in QuickBooks again. */
export function useRetryFailedQb(companyId: number) {
  return useQbMutation(companyId, () => retryFailedQb(companyId));
}
