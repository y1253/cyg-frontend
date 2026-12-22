import { useQueryClient } from '@tanstack/react-query';

/** Only this company's cache is stale — no other company's resolution changed. */
export function useInvalidateCompany(companyId: number) {
  const qc = useQueryClient();
  return () =>
    void qc.invalidateQueries({
      queryKey: ['phone-settings', 'company', companyId],
    });
}
