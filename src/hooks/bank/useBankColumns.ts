import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBankColumns } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

/** step11 part 4: the book's own columns (QuickBooks class / location / customer / fields). */
export function useBankColumns(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...key(companyId), 'columns'],
    queryFn: () => fetchBankColumns(token!, companyId),
    enabled: !!token && !!companyId,
    staleTime: 60_000,
  });
}
