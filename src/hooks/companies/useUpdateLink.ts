import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateLink } from '@/api/links';

export function useUpdateLink(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Parameters<typeof updateLink>[2] }) =>
      updateLink(token!, id, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['links', companyId] });
    },
  });
}
