import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setBankStartDates } from '@/api/bankFeeds';
import { key } from '@/hooks/bank/bankFeeds';

export function useSetBankStartDates(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      itemId: number;
      accounts: Array<{ id: number; startDate: string | null }>;
    }) => setBankStartDates(token!, companyId, v.itemId, v.accounts),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key(companyId) });
      void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
    },
  });
}
