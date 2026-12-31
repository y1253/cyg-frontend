import { mergeQbNames, type QbNameRef } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Merges one QuickBooks name into another. */
export function useMergeQbNames(companyId: number) {
  return useQbMutation(companyId, (v: { from: QbNameRef; into: QbNameRef; joinSplits: boolean }) =>
    mergeQbNames(companyId, v.from, v.into, v.joinSplits),
  );
}
