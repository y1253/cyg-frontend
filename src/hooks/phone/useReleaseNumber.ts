import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { releaseSupportNumber } from '@/api/phone';
import { useInvalidateNumber } from '@/hooks/phone/phoneNumber';

export function useReleaseNumber(companyId: number) {
  const { token } = useAuth();
  const invalidate = useInvalidateNumber(companyId);
  return useMutation({
    // `true` = the admin-only "Disconnect anyway" — see `releaseSupportNumber`.
    mutationFn: (deferIfLocked: boolean = false) =>
      releaseSupportNumber(token!, companyId, deferIfLocked),
    onSuccess: invalidate,
  });
}
