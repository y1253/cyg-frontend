import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { syncBankItem } from '@/api/bankFeeds';
import { key } from '@/hooks/bank/bankFeeds';

export function useSyncBankItem(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => syncBankItem(token!, companyId, itemId),
    onSettled: () => qc.invalidateQueries({ queryKey: key(companyId) }),
  });
}
