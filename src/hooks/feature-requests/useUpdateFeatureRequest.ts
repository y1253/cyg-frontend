import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateFeatureRequest, type FeatureStatus, type FeatureType } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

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
