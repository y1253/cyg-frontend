import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { uploadPhoneAudio } from '@/api/phoneAudio';
import { KEY } from '@/hooks/phone/phoneAudio';

export function useUploadPhoneAudio(
  onProgress?: (fraction: number) => void,
) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) =>
      uploadPhoneAudio(token!, file, name, onProgress),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
