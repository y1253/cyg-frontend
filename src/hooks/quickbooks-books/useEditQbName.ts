import { editQbName, type QbNameFieldsEdit, type QbRule } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Renames a name, files it under another category, or gives it other custom fields. */
export function useEditQbName(companyId: number) {
  return useQbMutation(
    companyId,
    (v: {
      row: Pick<QbRule, 'nameId' | 'subNameId'>;
      edit: { name?: string; category?: string } & QbNameFieldsEdit;
    }) => editQbName(companyId, v.row, v.edit),
  );
}
