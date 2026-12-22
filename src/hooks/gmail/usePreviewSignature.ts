import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { previewSignature } from '@/api/emailSignature';

/**
 * A MUTATION, not a query — like `usePreviewPhoneMessage`: it is fired deliberately as the
 * admin edits, and must never auto-refetch on window focus or remount.
 */
export function usePreviewSignature() {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (body: Parameters<typeof previewSignature>[1]) =>
      previewSignature(token!, body),
  });
}
