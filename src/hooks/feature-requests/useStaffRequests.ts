import { useQuery } from '@tanstack/react-query';
import { fetchStaffRequests } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { useBackstop } from '@/lib/realtime-status';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

/**
 * 2026-12-13: this staff member's bugs and suggestions (Building together, the bug button's
 * badge). Polls fast while a recording is being written up or a video is being made, so it
 * appears without a reload; otherwise the realtime push (a status change) refreshes it.
 */
export function useStaffRequests() {
  const { token } = useAuth();
  const backstop = useBackstop(60_000);
  return useQuery({
    queryKey: STAFF_REQUESTS_KEY,
    queryFn: () => fetchStaffRequests(token!),
    enabled: !!token,
    refetchInterval: (q) =>
      q.state.data?.some((r) => r.writing || r.videos.some((v) => v.status === 'PROCESSING'))
        ? 5000
        : backstop,
  });
}
