import { editQbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Changes a bank description of a name. */
export function useEditQbRule(companyId: number) {
  return useQbMutation(
    companyId,
    ({ ruleId, ...data }: { ruleId: number } & Parameters<typeof editQbRule>[2]) =>
      editQbRule(companyId, ruleId, data),
  );
}
