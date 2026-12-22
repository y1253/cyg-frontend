import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchPhoneDefaults } from '@/api/phoneSettings';

/** The global defaults every company inherits. */
export function usePhoneDefaults() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['phone-settings', 'defaults'],
    queryFn: () => fetchPhoneDefaults(token!),
    enabled: !!token,
  });
}
