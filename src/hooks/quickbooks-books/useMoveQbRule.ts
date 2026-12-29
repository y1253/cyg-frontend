import { moveQbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Gives a bank description, and its transactions in QuickBooks, to another name. */
export function useMoveQbRule(companyId: number) {
  return useQbMutation(companyId, ({ ruleId, name }: { ruleId: number; name: string }) =>
    moveQbRule(companyId, ruleId, name),
  );
}
