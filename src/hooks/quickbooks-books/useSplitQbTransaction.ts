import { splitQbTransaction } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Several categories; one line = no split. */
export function useSplitQbTransaction(companyId: number) {
  return useQbMutation(companyId, (v: { id: number; lines: Parameters<typeof splitQbTransaction>[2] }) => splitQbTransaction(companyId, v.id, v.lines));
}
