import { useQuery } from '@tanstack/react-query';
import { fetchCustomerInbox } from '@/api/customerInbox';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_INBOX_KEY } from '@/hooks/intake/customerInbox';

/** The customer inbox address and what it handled (step12). Refreshes every 20s while shown. */
export function useCustomerInbox() {
  const { token } = useAuth();
  return useQuery({
    queryKey: CUSTOMER_INBOX_KEY,
    queryFn: () => fetchCustomerInbox(token!),
    enabled: !!token,
    refetchInterval: 20_000,
  });
}
