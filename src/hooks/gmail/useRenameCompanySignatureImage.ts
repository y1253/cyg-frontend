import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { renameCompanySignatureImage } from '@/api/emailSignature';
import { companyImagesKey } from '@/hooks/gmail/emailSignature';

export function useRenameCompanySignatureImage(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      renameCompanySignatureImage(token!, companyId, id, name),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: companyImagesKey(companyId) }),
  });
}
