import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { mergeCustomerNames, type MergeNamesBody } from '@/api/customerRules';
import { key } from '@/hooks/customer-rules/customerNames';

/** Merge a name / sub-name into another; the answer is the fresh list. Rules change too. */
export function useMergeCustomerNames(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: MergeNamesBody) => mergeCustomerNames(token!, companyId, body),
    onSuccess: (names) => {
      qc.setQueryData(key(companyId), names);
      void qc.invalidateQueries({ queryKey: ['customer-rules', companyId] });
    },
  });
}
