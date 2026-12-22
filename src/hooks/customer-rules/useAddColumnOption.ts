import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { addColumnOption } from '@/api/customerNames';
import { useRefresh } from '@/hooks/customer-rules/rulesCatalog';

/** step8: one more option of a dropdown column (a class is made in QuickBooks too). */
export function useAddColumnOption(companyId: number) {
  const { token } = useAuth();
  const refresh = useRefresh(companyId);
  return useMutation({
    mutationFn: (v: { columnId: number; label: string }) =>
      addColumnOption(token!, companyId, v.columnId, v.label),
    onSuccess: refresh,
  });
}
