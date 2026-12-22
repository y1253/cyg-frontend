import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteContact } from '@/api/contacts';

export function useDeleteContact(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteContact(token!, id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['contacts', companyId] }),
  });
}
