import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createLink } from '@/api/links';

export function useCreateLink(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof createLink>[1]) =>
      createLink(token!, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['links', companyId] });
    },
  });
}
