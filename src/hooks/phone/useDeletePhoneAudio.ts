import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deletePhoneAudio } from '@/api/phoneAudio';
import { KEY } from '@/hooks/phone/phoneAudio';

export function useDeletePhoneAudio() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deletePhoneAudio(token!, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      // A company pointing at the deleted track now resolves to silence, so every
      // company's effective settings just changed — the same asymmetry the defaults
      // mutation has in usePhoneSettings.
      void qc.invalidateQueries({ queryKey: ['phone-settings'] });
    },
  });
}
