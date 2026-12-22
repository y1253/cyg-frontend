import { useMutation, useQueryClient } from '@tanstack/react-query';
import { pinRequest, type QueueEntry } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY, QUEUE_KEY } from '@/hooks/feature-requests/featureRequests';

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
