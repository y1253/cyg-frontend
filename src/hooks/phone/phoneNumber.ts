import { useQueryClient } from '@tanstack/react-query';

/**
 * Both writes invalidate the COMPANY query as well as the support-number one: attaching
 * mirrors the number onto `Company.supportNumber` server-side, and the page header and
 * the Support # field read it from there. Miss that and the header still says "no
 * support number" next to a freshly connected one.
 */
export function useInvalidateNumber(companyId: number) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['support-number', companyId] });
    void qc.invalidateQueries({ queryKey: ['company', companyId] });
  };
}
