import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createNote } from '@/api/notes';

export function useCreateNote(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { companyId: number; content: string }) => createNote(token!, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notes', companyId] });
    },
  });
}
