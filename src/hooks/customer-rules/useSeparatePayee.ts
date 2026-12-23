import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { separatePayee, type SeparateHistory } from '@/api/customerNames';

/** Request #49: one QuickBooks payee several categories share becomes a payee per category. */
export function useSeparatePayee(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { qboId: string; history: SeparateHistory }) =>
      separatePayee(token!, companyId, v.qboId, v.history),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['customer-names-full', companyId] }),
  });
}
