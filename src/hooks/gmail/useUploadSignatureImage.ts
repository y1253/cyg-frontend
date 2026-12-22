import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { uploadSignatureImage } from '@/api/emailSignature';
import { IMAGES_KEY } from '@/hooks/gmail/emailSignature';

export function useUploadSignatureImage(
  onProgress?: (fraction: number) => void,
) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) =>
      uploadSignatureImage(token!, file, name, onProgress),
    onSuccess: () => void qc.invalidateQueries({ queryKey: IMAGES_KEY }),
  });
}
