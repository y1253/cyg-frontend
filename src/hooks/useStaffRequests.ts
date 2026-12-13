import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FeatureType } from '@/api/featureRequests';
import {
  addStaffRequestFiles,
  createStaffRequest,
  deleteStaffRequest,
  deleteStaffRequestFile,
  fetchStaffRequests,
} from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { useBackstop } from '@/lib/realtime-status';

/** ⚠️ The realtime topic `feature-requests` invalidates exactly this key (`lib/realtime-topics.ts`). */
export const STAFF_REQUESTS_KEY = ['staff-requests'] as const;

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

export function useCreateStaffRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { summary: string; request?: string; type?: FeatureType; files?: File[] }) =>
      createStaffRequest(token!, input, input.files),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}

export function useDeleteStaffRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteStaffRequest(token!, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}

export function useAddStaffRequestFiles() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, files }: { requestId: number; files: File[] }) =>
      addStaffRequestFiles(token!, requestId, files),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}

export function useDeleteStaffRequestFile() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fileId: number) => deleteStaffRequestFile(token!, fileId),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
