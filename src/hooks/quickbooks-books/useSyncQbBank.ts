import { syncQbBank } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Asks the bank for new transactions now. */
export function useSyncQbBank(companyId: number) {
  return useQbMutation(companyId, (itemId: number) => syncQbBank(itemId));
}
