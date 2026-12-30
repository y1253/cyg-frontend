import { setQbNameActive, type QbNameRef } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Makes a name inactive, or active again, in QuickBooks too. */
export function useSetQbNameActive(companyId: number) {
  return useQbMutation(companyId, (v: { row: QbNameRef; active: boolean }) =>
    setQbNameActive(companyId, v.row, v.active),
  );
}
