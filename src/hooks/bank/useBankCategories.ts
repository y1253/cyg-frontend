import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBankCategories } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

export function useBankCategories(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...key(companyId), 'categories'],
    queryFn: () => fetchBankCategories(token!, companyId),
    enabled: !!token && !!companyId,
    staleTime: 5 * 60_000,
  });
}
