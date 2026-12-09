import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchFeatureRequestOpenCount,
  fetchFeatureRequests,
  updateFeatureRequest,
  type FeatureStatus,
  type FeatureType,
} from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';

export const FEATURE_REQUESTS_KEY = ['feature-requests'] as const;
const KEY = FEATURE_REQUESTS_KEY;

/** step12e: what customers asked the AI for that the app does not do yet. ADMIN only. */
export function useFeatureRequests(status: FeatureStatus | null, type: FeatureType | null = null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'list', status, type],
    queryFn: () => fetchFeatureRequests(token!, status ?? undefined, type ?? undefined),
    enabled: !!token,
  });
}

/** Requests nobody has looked at yet — the tab's badge. */
export function useFeatureRequestOpenCount() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'open-count'],
    queryFn: () => fetchFeatureRequestOpenCount(token!),
    enabled: !!token,
  });
}

export function useUpdateFeatureRequest() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: number;
      status?: FeatureStatus;
      staffNote?: string;
      type?: FeatureType;
    }) =>
      updateFeatureRequest(token!, id, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
