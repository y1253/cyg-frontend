import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addRequestComment,
  fetchFeatureRequestOpenCount,
  fetchFeatureRequests,
  fetchRequestQueue,
  pinRequest,
  removeRequestComment,
  unpinRequest,
  updateFeatureRequest,
  type FeatureStatus,
  type FeatureType,
  type QueueEntry,
} from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';

export const FEATURE_REQUESTS_KEY = ['feature-requests'] as const;
const KEY = FEATURE_REQUESTS_KEY;
const QUEUE_KEY = [...KEY, 'queue'] as const;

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

/** step8 (2026-12-20, request #36): add / remove a team comment (every asker is told of a new one). */
export function useRequestComment() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; text: string } | { id: number; removeId: number }) =>
      'removeId' in v ? removeRequestComment(token!, v.id, v.removeId) : addRequestComment(token!, v.id, v.text),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

/** step8: the queue, first in line first. */
export function useRequestQueue() {
  const { token } = useAuth();
  return useQuery({
    queryKey: QUEUE_KEY,
    queryFn: () => fetchRequestQueue(token!),
    enabled: !!token,
  });
}

/**
 * step8: an admin drops a request at a spot — it is PINNED there. The new order (`order`,
 * request ids) is written into the cache at once, because the drop already moved the row on
 * screen; the server's answer replaces it, an error restores the snapshot.
 */
export function usePinRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, position }: { id: number; position: number; order: number[] }) =>
      pinRequest(token!, id, position),
    onMutate: async ({ id, order }) => {
      await qc.cancelQueries({ queryKey: QUEUE_KEY });
      const previous = qc.getQueryData<QueueEntry[]>(QUEUE_KEY);
      if (previous) {
        const byId = new Map(previous.map((e) => [e.id, e]));
        const next: QueueEntry[] = [];
        for (const [i, rid] of order.entries()) {
          const e = byId.get(rid);
          if (e) next.push({ ...e, position: i + 1, pinned: e.pinned || rid === id });
        }
        qc.setQueryData(QUEUE_KEY, next);
      }
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(QUEUE_KEY, ctx.previous);
    },
    onSuccess: (queue) => qc.setQueryData(QUEUE_KEY, queue),
    onSettled: () => qc.invalidateQueries({ queryKey: [...KEY, 'list'] }),
  });
}

export function useUnpinRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => unpinRequest(token!, id),
    onSuccess: (queue) => qc.setQueryData(QUEUE_KEY, queue),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
