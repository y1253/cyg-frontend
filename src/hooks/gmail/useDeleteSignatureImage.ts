import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteSignatureImage } from '@/api/emailSignature';
import { IMAGES_KEY } from '@/hooks/gmail/emailSignature';

export function useDeleteSignatureImage() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteSignatureImage(token!, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: IMAGES_KEY });
      // A signature pointing at the deleted logo now renders without one, so every
      // company's effective signature just changed — the same asymmetry the defaults
      // mutation has, and the same reason useDeletePhoneAudio invalidates phone-settings.
      void qc.invalidateQueries({ queryKey: ['email-signature'] });
      void qc.invalidateQueries({ queryKey: ['gmail-account'] });
    },
  });
}
