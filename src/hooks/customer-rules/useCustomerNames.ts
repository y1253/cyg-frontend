import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCustomerNames } from '@/api/customerRules';
import { key } from '@/hooks/customer-rules/customerNames';

/** step11 part 2 (2026-11-26): every payee name of the company's book (the Rules tab's drag list). */
export function useCustomerNames(companyId: number, enabled = true) {
  const { token } = useAuth();
  return useQuery({
    queryKey: key(companyId),
    queryFn: () => fetchCustomerNames(token!, companyId),
    enabled: !!token && !!companyId && enabled,
    staleTime: 30_000,
  });
}
