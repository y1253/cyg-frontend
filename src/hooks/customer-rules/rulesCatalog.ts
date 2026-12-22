import { useQueryClient } from '@tanstack/react-query';
import { namesFullKey } from '@/hooks/customer-rules/customerNamesFull';

/** Everything a new category / option / split rule shows up in. */
export function useRefresh(companyId: number) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: namesFullKey(companyId) });
    void qc.invalidateQueries({ queryKey: ['customer-names', companyId] });
    void qc.invalidateQueries({ queryKey: ['customer-rules', companyId] });
    void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
  };
}
