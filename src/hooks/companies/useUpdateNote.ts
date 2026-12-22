import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateNote } from '@/api/notes';

export function useUpdateNote(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) =>
      updateNote(token!, id, { content }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notes', companyId] });
    },
  });
}
