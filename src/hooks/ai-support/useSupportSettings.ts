import { useQuery } from '@tanstack/react-query';
import { fetchSupportSettings } from '@/api/aiSupport';
import { useAuth } from '@/context/AuthContext';

export const supportSettingsKey = (companyId: number) => ['ai-support-settings', companyId];

export function useSupportSettings(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: supportSettingsKey(companyId),
    queryFn: () => fetchSupportSettings(token!, companyId),
    enabled: !!token,
  });
}
