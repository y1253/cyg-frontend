import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FeatureType } from '@/api/featureRequests';
import { createStaffRequest } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

export function useCreateStaffRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { summary: string; request?: string; type?: FeatureType; files?: File[] }) =>
      createStaffRequest(token!, input, input.files),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
