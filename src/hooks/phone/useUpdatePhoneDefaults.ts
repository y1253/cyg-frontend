import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updatePhoneDefaults, type EffectivePhoneSettings } from '@/api/phoneSettings';

/**
 * Saving the DEFAULTS invalidates the whole `['phone-settings']` prefix.
 *
 * The asymmetry with the per-company hook below is deliberate: changing a default changes
 * the `effective` block of every company that inherits it, so a cached company card would
 * keep showing the old inherited value in its greyed-out "Use default" fields.
 */
export function useUpdatePhoneDefaults() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<EffectivePhoneSettings>) =>
      updatePhoneDefaults(token!, data),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['phone-settings'] }),
  });
}
