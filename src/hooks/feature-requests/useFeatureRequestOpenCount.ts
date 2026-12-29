import { useQuery } from '@tanstack/react-query';
import { fetchFeatureRequestOpenCount } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/** Requests nobody has looked at yet + askers' private replies nobody opened — the tab's badge. */
export function useFeatureRequestOpenCount() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'open-count'],
    queryFn: () => fetchFeatureRequestOpenCount(token!),
    enabled: !!token,
    refetchInterval: 60_000,
  });
}
