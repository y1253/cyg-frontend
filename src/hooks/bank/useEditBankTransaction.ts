import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { editBankTransaction } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

export function useEditBankTransaction(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: number;
      name?: string;
      category?: string;
      scope: 'ALWAYS' | 'ONCE';
    }) => {
      const { id, ...body } = v;
      return editBankTransaction(token!, companyId, id, body);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key(companyId) });
      // The customer's rules may have moved with it (the Rules tab reads them).
      void qc.invalidateQueries({ queryKey: ['customer-rules', companyId] });
    },
  });
}
