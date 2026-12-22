import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteCustomerAiRule } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_KEY } from '@/hooks/ai-review/aiRules';

export function useDeleteCustomerAiRule(customerId: number) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ruleId: number) => deleteCustomerAiRule(token!, customerId, ruleId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...CUSTOMER_KEY, customerId] }),
  });
}
