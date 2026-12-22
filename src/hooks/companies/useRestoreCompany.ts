import { useMutation, useQueryClient } from '@tanstack/react-query';
import { restoreCompany } from '@/api/companies';
import { useAuth } from '@/context/AuthContext';

export function useRestoreCompany() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => restoreCompany(token!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['companies', 'deleted'] });
    },
  });
}
