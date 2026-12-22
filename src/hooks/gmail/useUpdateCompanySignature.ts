import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateCompanySignature, type EmailSignatureOverrides } from '@/api/emailSignature';
import { useInvalidateCompany } from '@/hooks/gmail/emailSignature';

export function useUpdateCompanySignature(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateCompany(companyId);
  return useMutation({
    mutationFn: (data: Partial<EmailSignatureOverrides>) =>
      updateCompanySignature(token!, companyId, data),
    onSuccess: invalidate,
  });
}
