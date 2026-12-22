import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { renameSignatureImage } from '@/api/emailSignature';
import { IMAGES_KEY } from '@/hooks/gmail/emailSignature';

export function useRenameSignatureImage() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      renameSignatureImage(token!, id, name),
    onSuccess: () => void qc.invalidateQueries({ queryKey: IMAGES_KEY }),
  });
}
