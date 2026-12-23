import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setBankAccounts, type BankAccountSetup } from '@/api/bankFeeds';
import { key, qboAccountsKey } from '@/hooks/bank/bankFeeds';

/** Saves a connection's account setup: start dates + the QuickBooks account of each. */
export function useSetBankAccounts(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { itemId: number; accounts: BankAccountSetup[] }) =>
      setBankAccounts(token!, companyId, v.itemId, v.accounts),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key(companyId) });
      void qc.invalidateQueries({ queryKey: qboAccountsKey(companyId) });
      void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
    },
  });
}
