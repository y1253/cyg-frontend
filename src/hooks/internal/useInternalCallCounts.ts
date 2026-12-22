import { useBackstop } from '@/lib/realtime-status';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchInternalCallCounts } from '@/api/internalCalls';

/**
 * Unread / uncompleted call totals for the folder chips.
 *
 * Summed with the message counts rather than replacing them — the same way
 * `CommunicationsTab` adds the phone contribution onto the mailbox's.
 */
export function useInternalCallCounts(active: boolean) {
  const { token } = useAuth();
  // The realtime channel announces changes; this poll is only the backstop.
  const pollMs = useBackstop(30000);
  return useQuery({
    queryKey: ['internal-call-counts'],
    queryFn: () => fetchInternalCallCounts(token!),
    enabled: !!token && active,
    refetchInterval: active ? pollMs : false,
  });
}
