import { turnOnQb } from '@/api/quickbooksBooks';
import { useQbMutation } from './useQbMutation';

/** Brings QuickBooks in from a day (null = everything). ADMIN. */
export function useTurnOnQb(companyId: number) {
  return useQbMutation(companyId, (since: string | null) => turnOnQb(companyId, since));
}
