import { editQbName, type QbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Renames a name, or files it under another category. */
export function useEditQbName(companyId: number) {
  return useQbMutation(companyId, (v: { row: Pick<QbRule, 'nameId' | 'subNameId'>; edit: { name?: string; category?: string } }) => editQbName(companyId, v.row, v.edit));
}
