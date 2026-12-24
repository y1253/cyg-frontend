import { setupQbBank, type QbBankSetup } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** First day and QuickBooks account of each bank account. ADMIN. */
export function useSetupQbBank(companyId: number) {
  return useQbMutation(companyId, (v: { itemId: number; accounts: QbBankSetup[] }) => setupQbBank(companyId, v.itemId, v.accounts));
}
