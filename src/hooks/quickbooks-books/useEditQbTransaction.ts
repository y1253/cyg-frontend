import { editQbTransaction, type QbTransactionEdit } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Name, category, memo, class … of one transaction. */
export function useEditQbTransaction(companyId: number) {
  return useQbMutation(companyId, (v: { id: number; edit: QbTransactionEdit }) => editQbTransaction(companyId, v.id, v.edit));
}
