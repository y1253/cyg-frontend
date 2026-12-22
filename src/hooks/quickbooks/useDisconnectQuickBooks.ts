import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { disconnectQuickBooks } from '@/api/quickbooks';

export function useDisconnectQuickBooks(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => disconnectQuickBooks(token!, companyId),
    onSettled: () => qc.invalidateQueries({ queryKey: ['quickbooks', companyId] }),
  });
}
