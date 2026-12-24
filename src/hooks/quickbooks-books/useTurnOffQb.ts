import { turnOffQb } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** ADMIN. What was brought in stays. */
export function useTurnOffQb(companyId: number) {
  return useQbMutation(companyId, () => turnOffQb(companyId));
}
