import { removeQbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Forgets a bank description. */
export function useRemoveQbRule(companyId: number) {
  return useQbMutation(companyId, (ruleId: number) => removeQbRule(companyId, ruleId));
}
