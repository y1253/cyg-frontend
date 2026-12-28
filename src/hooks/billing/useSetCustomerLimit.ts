import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setCustomerLimit, type CustomerLimitInput } from '@/api/customerBilling';

/** A customer's own monthly limit (transactions or USD); null = the plan's. */
export function useSetCustomerLimit(customerId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CustomerLimitInput) => setCustomerLimit(token!, customerId, data),
    onSuccess: data => {
      qc.setQueryData(['customer-billing', 'subscription', customerId], data);
      void qc.invalidateQueries({ queryKey: ['customer-billing', 'subscriptions'] });
    },
  });
}
