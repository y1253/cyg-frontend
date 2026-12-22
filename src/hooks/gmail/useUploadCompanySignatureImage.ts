import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { uploadCompanySignatureImage } from '@/api/emailSignature';
import { companyImagesKey } from '@/hooks/gmail/emailSignature';

// ── One company's own logos ─────────────────────────────────────────────────
//
// These invalidate only that company's list. They deliberately do NOT blow away the whole
// `['email-signature']` prefix the way the firm-wide delete does: a scoped logo can only
// ever be named by its own company's settings row, which `assertUsableBy` guarantees on
// the server, so no other company's effective signature can have changed.

export function useUploadCompanySignatureImage(
  companyId: number,
  onProgress?: (fraction: number) => void,
) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) =>
      uploadCompanySignatureImage(token!, companyId, file, name, onProgress),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: companyImagesKey(companyId) }),
  });
}
