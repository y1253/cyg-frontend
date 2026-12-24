import { addQbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** A bank description that belongs to a name. */
export function useAddQbRule(companyId: number) {
  return useQbMutation(companyId, (rule: Parameters<typeof addQbRule>[1]) => addQbRule(companyId, rule));
}
