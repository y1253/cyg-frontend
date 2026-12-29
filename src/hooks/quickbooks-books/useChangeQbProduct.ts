import { editQbProduct, mergeQbProducts, removeQbProductRule } from '@/api/quickbooksReceipts';
import { useQbMutation } from './useQbMutation';

type Change =
  | { action: 'edit'; id: number; category?: string; name?: string; past?: boolean }
  | { action: 'merge'; fromId: number; intoId: number }
  | { action: 'remove'; id: number };

export const useChangeQbProduct = (companyId: number) =>
  useQbMutation<Change, unknown>(companyId, (c) => {
    if (c.action === 'merge') return mergeQbProducts(companyId, c.fromId, c.intoId);
    if (c.action === 'remove') return removeQbProductRule(companyId, c.id);
    const { category, name, past } = c;
    return editQbProduct(companyId, c.id, { category, name, past });
  });
