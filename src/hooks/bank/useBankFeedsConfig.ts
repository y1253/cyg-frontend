import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBankConfig } from '@/api/bankFeeds';
import { key } from '@/hooks/bank/bankFeeds';

export function useBankFeedsConfig(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...key(companyId), 'config'],
    queryFn: () => fetchBankConfig(token!, companyId),
    enabled: !!token && !!companyId,
    staleTime: 10 * 60_000,
  });
}
