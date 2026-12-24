import { disconnectQbBank } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Removes a bank connection. ADMIN. */
export function useDisconnectQbBank(companyId: number) {
  return useQbMutation(companyId, (itemId: number) => disconnectQbBank(itemId));
}
