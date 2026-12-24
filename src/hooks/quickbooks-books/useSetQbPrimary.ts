import { setQbPrimary } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** The one new transactions of its name get. */
export function useSetQbPrimary(companyId: number) {
  return useQbMutation(companyId, (subNameId: number) => setQbPrimary(companyId, subNameId));
}
