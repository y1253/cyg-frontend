import { useQuery } from '@tanstack/react-query';
import { fetchCustomerAi } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_KEY } from '@/hooks/ai-review/aiRules';

/** One customer's private AI rules and their messages with the assistant. */
export function useCustomerAi(customerId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...CUSTOMER_KEY, customerId],
    queryFn: () => fetchCustomerAi(token!, customerId),
    enabled: !!token && customerId > 0,
  });
}
