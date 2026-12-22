import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { adoptPayee } from '@/api/customerNames';

/**
 * step8 part 2: open a QuickBooks payee with no transactions — the customer API makes its
 * (linked) book name; the list is refetched so the row carries it and its editor opens.
 */
export function useAdoptPayee(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (qboId: string) => adoptPayee(token!, companyId, qboId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['customer-names-full', companyId] }),
  });
}
