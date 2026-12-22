import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBankTransactions } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

/** step11: the company's categorised bank transactions, 100 families a page. */
export function useBankTransactions(companyId: number, q: string) {
  const { token } = useAuth();
  return useInfiniteQuery({
    queryKey: [...key(companyId), 'page', q],
    queryFn: ({ pageParam }) => fetchBankTransactions(token!, companyId, pageParam, q),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: !!token && !!companyId,
  });
}
