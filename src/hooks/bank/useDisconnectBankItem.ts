import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { disconnectBankItem } from '@/api/bankFeeds';
import { key } from '@/hooks/bank/bankFeeds';

export function useDisconnectBankItem(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => disconnectBankItem(token!, companyId, itemId),
    onSettled: () => qc.invalidateQueries({ queryKey: key(companyId) }),
  });
}
