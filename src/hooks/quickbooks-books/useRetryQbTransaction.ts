import { retryQbTransaction } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Sends a failed transaction again. */
export function useRetryQbTransaction(companyId: number) {
  return useQbMutation(companyId, (id: number) => retryQbTransaction(companyId, id));
}
