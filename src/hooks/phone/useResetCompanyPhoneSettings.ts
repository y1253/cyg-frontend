import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { resetCompanyPhoneSettings } from '@/api/phoneSettings';
import { useInvalidateCompany } from '@/hooks/phone/phoneSettings';

export function useResetCompanyPhoneSettings(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateCompany(companyId);
  return useMutation({
    mutationFn: () => resetCompanyPhoneSettings(token!, companyId),
    onSuccess: invalidate,
  });
}
