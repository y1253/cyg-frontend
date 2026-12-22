import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteNote } from '@/api/notes';

export function useDeleteNote(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteNote(token!, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notes', companyId] });
    },
  });
}
