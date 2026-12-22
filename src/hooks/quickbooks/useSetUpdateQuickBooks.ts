import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setUpdateQuickBooks } from '@/api/quickbooks';

/** step11: send the company's bank transactions to QuickBooks (ADMIN). */
export function useSetUpdateQuickBooks(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => setUpdateQuickBooks(token!, companyId, on),
    onSuccess: (status) => qc.setQueryData(['quickbooks', companyId], status),
  });
}
