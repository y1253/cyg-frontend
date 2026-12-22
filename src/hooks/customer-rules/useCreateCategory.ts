import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createCategory, type CategoryType } from '@/api/customerNames';
import { useRefresh } from '@/hooks/customer-rules/rulesCatalog';

/** step8 (2026-12-02): a new category of the book (made in QuickBooks too). */
export function useCreateCategory(companyId: number) {
  const { token } = useAuth();
  const refresh = useRefresh(companyId);
  return useMutation({
    mutationFn: (v: { name: string; type: CategoryType }) =>
      createCategory(token!, companyId, v),
    onSuccess: refresh,
  });
}
