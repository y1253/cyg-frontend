import { useQuery } from '@tanstack/react-query';
import { fetchQbOptions } from '@/api/quickbooksBooks';

/** Categories, classes, customers … as QuickBooks has them. Management only. */
export function useQbOptions(companyId: number, enabled: boolean) {
  return useQuery({
    queryKey: ['quickbooks-books-options', companyId],
    queryFn: () => fetchQbOptions(companyId),
    enabled: enabled && !!companyId,
    staleTime: 5 * 60_000,
  });
}
