import { syncQb } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Reads what changed in QuickBooks. */
export function useSyncQb(companyId: number) {
  return useQbMutation(companyId, () => syncQb(companyId));
}
