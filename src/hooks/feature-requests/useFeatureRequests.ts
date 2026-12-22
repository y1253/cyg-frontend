import { useQuery } from '@tanstack/react-query';
import { fetchFeatureRequests, type FeatureStatus, type FeatureType } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/** step12e: what customers asked for that the app does not do yet, and bugs. ADMIN only. */
export function useFeatureRequests(
  status: FeatureStatus | null,
  type: FeatureType | null = null,
  sort: 'queue' | null = null,
) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'list', status, type, sort],
    queryFn: () => fetchFeatureRequests(token!, status ?? undefined, type ?? undefined, sort ?? undefined),
    enabled: !!token,
  });
}
