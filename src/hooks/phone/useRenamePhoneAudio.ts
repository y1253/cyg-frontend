import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { renamePhoneAudio } from '@/api/phoneAudio';
import { KEY } from '@/hooks/phone/phoneAudio';

export function useRenamePhoneAudio() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      renamePhoneAudio(token!, id, name),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
