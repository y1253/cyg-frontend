import { useBackstop } from '@/lib/realtime-status';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchInternalUncompletedCount } from '@/api/internalMessages';

/** Drives the folder-tab badge inside the tab (the dashboard badge comes from
 *  /communications/uncompleted-counts, which folds this same number in). */
export function useInternalUncompletedCount() {
  const { token } = useAuth();
  // The realtime channel announces changes; this poll is only the backstop.
  const pollMs = useBackstop(30000);
  return useQuery({
    queryKey: ['internal-uncompleted-count'],
    queryFn: () => fetchInternalUncompletedCount(token!),
    enabled: !!token,
    refetchInterval: pollMs,
  });
}
