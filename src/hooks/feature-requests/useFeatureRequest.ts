import { useQuery } from '@tanstack/react-query';
import { fetchFeatureRequest } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/**
 * 2026-12-29: one request, for a `?request=<id>` link whose row is not on a loaded page of the
 * (infinite) list. `id` null = not needed.
 */
export function useFeatureRequest(id: number | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'one', id],
    queryFn: () => fetchFeatureRequest(token!, id!),
    enabled: !!token && id !== null,
  });
}
