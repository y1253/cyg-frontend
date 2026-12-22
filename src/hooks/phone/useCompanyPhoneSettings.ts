import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCompanyPhoneSettings } from '@/api/phoneSettings';

/** One company's overrides, the resolved values, and the defaults behind them. */
export function useCompanyPhoneSettings(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['phone-settings', 'company', companyId],
    queryFn: () => fetchCompanyPhoneSettings(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
