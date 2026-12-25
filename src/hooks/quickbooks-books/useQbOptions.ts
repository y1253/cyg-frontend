import { useQuery } from '@tanstack/react-query';
import { fetchQbOptions } from '@/api/quickbooksBooks';

export const qbOptionsKey = (companyId: number) => ['quickbooks-books-options', companyId];

/** Categories, classes, customers … as QuickBooks has them. Management only. */
export function useQbOptions(companyId: number, enabled: boolean) {
  return useQuery({
    queryKey: qbOptionsKey(companyId),
    queryFn: () => fetchQbOptions(companyId),
    enabled: enabled && !!companyId,
    staleTime: 5 * 60_000,
  });
}
