import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { resetCompanySignature } from '@/api/emailSignature';
import { useInvalidateCompany } from '@/hooks/gmail/emailSignature';

export function useResetCompanySignature(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateCompany(companyId);
  return useMutation({
    mutationFn: () => resetCompanySignature(token!, companyId),
    onSuccess: invalidate,
  });
}
