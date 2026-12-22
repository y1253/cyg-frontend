import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteCompanySignatureImage } from '@/api/emailSignature';
import { companyImagesKey, useInvalidateCompany } from '@/hooks/gmail/emailSignature';

export function useDeleteCompanySignatureImage(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const invalidate = useInvalidateCompany(companyId);
  return useMutation({
    mutationFn: (id: number) =>
      deleteCompanySignatureImage(token!, companyId, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyImagesKey(companyId) });
      // This company's signature may have been pointing at the logo just removed, so its
      // effective block and the composer seed both changed. `useInvalidateCompany` is
      // already exactly that pair — reused rather than restated.
      invalidate();
    },
  });
}
