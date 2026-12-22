import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchNamesFull } from '@/api/customerNames';
import { namesFullKey } from '@/hooks/customer-rules/customerNamesFull';

/** 2026-11-27: the customer site's Names-tab view of the company's book (the name editor). */
export function useCustomerNamesFull(companyId: number, enabled = true) {
  const { token } = useAuth();
  return useQuery({
    queryKey: namesFullKey(companyId),
    queryFn: () => fetchNamesFull(token!, companyId),
    enabled: !!token && !!companyId && enabled,
    staleTime: 30_000,
  });
}
