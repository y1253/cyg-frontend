import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import type { CostRange } from '@/api/aiCosts';
import { fetchCustomerUsage } from '@/api/customers';

/** One customer's whole cost over the period — AI, texts, WhatsApp, calls (ADMIN only). */
export function useCustomerUsage(customerId: number, range: CostRange) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['customers', customerId, 'usage', range.from ?? '', range.to ?? ''],
    queryFn: () => fetchCustomerUsage(token!, customerId, range),
    enabled: !!token,
  });
}
