import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setCompanyCustomer } from '@/api/companies';

/** step8 (#22): change / remove a company's cygfinance.com account (ADMIN). */
export function useSetCompanyCustomer(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (customerId: number | null) => setCompanyCustomer(token!, companyId, customerId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['company', companyId] });
      // The Rules / Bank tabs read the company's book through its customer.
      void qc.invalidateQueries({ queryKey: ['customer-rules'] });
      void qc.invalidateQueries({ queryKey: ['customer-names-full'] });
    },
  });
}
