import { useQuery } from '@tanstack/react-query';
import { fetchIntakeNumbers, isWhatsAppSettingUp, type NumberLine } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { numbersKey } from '@/hooks/intake/intakeNumbers';

/** A line's numbers (the customer site's receipt numbers, or AI support), active first. ADMIN only. */
export function useIntakeNumbers(line: NumberLine = 'intake') {
  const { token } = useAuth();
  return useQuery({
    queryKey: numbersKey(line),
    queryFn: () => fetchIntakeNumbers(token!, line),
    enabled: !!token,
    // WhatsApp setup finishes on the server (Meta's code is read off the number): poll only
    // while a number is still being set up.
    refetchInterval: (q) => (q.state.data?.some(isWhatsAppSettingUp) ? 4000 : false),
  });
}
