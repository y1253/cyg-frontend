import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCustomerVoice } from '@/api/customerVoice';
import { KEY } from '@/hooks/intake/customerVoice';

/** step12: the customer site's AI phone settings (ADMIN). */
export function useCustomerVoice() {
  const { token } = useAuth();
  return useQuery({ queryKey: KEY, queryFn: () => fetchCustomerVoice(token!), enabled: !!token });
}
