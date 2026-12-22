import { useQuery } from '@tanstack/react-query';
import { fetchIntakeNumbers, isWhatsAppSettingUp } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/intakeNumbers';

/** The customer site's receipt numbers, active first. ADMIN only. */
export function useIntakeNumbers() {
  const { token } = useAuth();
  return useQuery({
    queryKey: KEY,
    queryFn: () => fetchIntakeNumbers(token!),
    enabled: !!token,
    // WhatsApp setup finishes on the server (Meta's code is read off the number): poll only
    // while a number is still being set up.
    refetchInterval: (q) => (q.state.data?.some(isWhatsAppSettingUp) ? 4000 : false),
  });
}
