import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateCompanyPhoneSettings, type PhoneSettingsOverrides } from '@/api/phoneSettings';
import { useInvalidateCompany } from '@/hooks/phone/phoneSettings';

export function useUpdateCompanyPhoneSettings(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateCompany(companyId);
  return useMutation({
    mutationFn: (data: Partial<PhoneSettingsOverrides>) =>
      updateCompanyPhoneSettings(token!, companyId, data),
    onSuccess: invalidate,
  });
}
