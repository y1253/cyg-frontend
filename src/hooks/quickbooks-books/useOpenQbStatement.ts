import { useMutation } from '@tanstack/react-query';
import { openQbStatement } from '@/api/quickbooksBooks';

/** Opens the bank statement a transaction is on. Changes nothing. */
export function useOpenQbStatement(companyId: number) {
  return useMutation({
    mutationFn: (transactionId: number) => openQbStatement(companyId, transactionId),
  });
}
