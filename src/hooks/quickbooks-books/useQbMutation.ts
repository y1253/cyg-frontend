import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qbKey } from './keys';

/** One change to a company's QuickBooks books: everything of them is read again after it. */
export function useQbMutation<TInput, TResult>(
  companyId: number,
  mutationFn: (input: TInput) => Promise<TResult>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qbKey(companyId) });
      void qc.invalidateQueries({ queryKey: ['quickbooks', companyId] });
    },
  });
}
