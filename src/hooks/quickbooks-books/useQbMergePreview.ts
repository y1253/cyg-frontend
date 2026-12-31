import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { previewQbMerge, type QbRule } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

/** What merging two names would do; asked again each time the window opens. */
export function useQbMergePreview(
  companyId: number,
  from: QbRule,
  into: QbRule,
  joinSplits?: boolean,
) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'merge-preview', from.key, into.key, joinSplits ?? null],
    queryFn: () => previewQbMerge(companyId, from, into, joinSplits),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
}
