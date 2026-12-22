import { useQuery } from '@tanstack/react-query';
import { fetchRequestQueue } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { QUEUE_KEY } from '@/hooks/feature-requests/featureRequests';

/** step8: the queue, first in line first. */
export function useRequestQueue() {
  const { token } = useAuth();
  return useQuery({
    queryKey: QUEUE_KEY,
    queryFn: () => fetchRequestQueue(token!),
    enabled: !!token,
  });
}
