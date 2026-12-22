import { useMutation, useQueryClient } from '@tanstack/react-query';
import { permanentDeleteCompany } from '@/api/companies';
import { useAuth } from '@/context/AuthContext';

export function usePermanentDeleteCompany() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => permanentDeleteCompany(token!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies', 'deleted'] });
    },
  });
}
