import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { previewPhoneMessage } from '@/api/phoneSettings';

/**
 * "What would a caller hear?" — a MUTATION rather than a query, like
 * `useSearchAvailableNumbers`: it is fired deliberately as the admin types, and must
 * never auto-refetch on window focus or remount.
 */
export function usePreviewPhoneMessage() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (data: { template: string; companyId?: number; at?: string }) =>
      previewPhoneMessage(token!, data),
  });
}
