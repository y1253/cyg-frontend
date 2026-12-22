import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { attachSupportNumber } from '@/api/phone';
import { useInvalidateNumber } from '@/hooks/phone/phoneNumber';

export function useAttachNumber(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateNumber(companyId);
  return useMutation({
    mutationFn: (data: Parameters<typeof attachSupportNumber>[2]) =>
      attachSupportNumber(token!, companyId, data),
    onSuccess: invalidate,
  });
}
