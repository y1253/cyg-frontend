import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateSignatureDefaults, type EffectiveEmailSignature } from '@/api/emailSignature';

/**
 * Saving the DEFAULTS invalidates the whole `['email-signature']` prefix.
 *
 * The asymmetry with the per-company hook below is deliberate: changing a default changes
 * the `effective` block of every company that inherits it, so a cached company card would
 * keep showing the old inherited value in its greyed-out "Use default" fields.
 *
 * `['gmail-account']` goes too — that query carries `signatureHtml`, which is what actually
 * seeds a composer. Without this, a staff member with the tab already open keeps seeding
 * the old signature into new emails until something else refetches.
 */
export function useUpdateSignatureDefaults() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<EffectiveEmailSignature>) =>
      updateSignatureDefaults(token!, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['email-signature'] });
      void qc.invalidateQueries({ queryKey: ['gmail-account'] });
    },
  });
}
