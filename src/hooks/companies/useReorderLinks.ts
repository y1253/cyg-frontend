import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { reorderLinks, type CompanyLink } from '@/api/links';

/**
 * Persist a drag-reorder.
 *
 * Unlike the invalidate-only mutations above this one MUST write the new order
 * into the cache in `onMutate`: the drop has already moved the row on screen, and
 * waiting for the round-trip would let the list snap back to the old order for a
 * frame. `onError` restores the snapshot; `onSettled` re-syncs with the server.
 */
export function useReorderLinks(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const key = ['links', companyId];
  return useMutation({
    mutationFn: (ids: number[]) => reorderLinks(token!, companyId, ids),
    onMutate: async (ids: number[]) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<CompanyLink[]>(key);
      if (previous) {
        const byId = new Map(previous.map((l) => [l.id, l]));
        const next = ids
          .map((id) => byId.get(id))
          .filter((l): l is CompanyLink => !!l);
        // Anything the caller didn't list (a link added in another tab) keeps its
        // place at the end rather than vanishing from the list.
        for (const l of previous) if (!ids.includes(l.id)) next.push(l);
        qc.setQueryData(key, next);
      }
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key });
    },
  });
}
