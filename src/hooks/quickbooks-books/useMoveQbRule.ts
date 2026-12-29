import { moveQbRule, type QbNewNameSettings } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Gives a bank description, and its transactions in QuickBooks, to another name. */
export function useMoveQbRule(companyId: number) {
  return useQbMutation(
    companyId,
    ({ ruleId, name, settings }: { ruleId: number; name: string; settings?: QbNewNameSettings }) =>
      moveQbRule(companyId, ruleId, name, settings),
  );
}
