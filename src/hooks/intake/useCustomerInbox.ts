import { useQuery } from '@tanstack/react-query';
import { fetchCustomerInbox } from '@/api/customerInbox';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_INBOX_KEY } from '@/hooks/intake/customerInbox';

/** The firm's customer inbox and what it handled (step12). Refreshes every 20s while shown. */
export function useCustomerInbox(fast = false) {
  const { token } = useAuth();
  return useQuery({
    queryKey: CUSTOMER_INBOX_KEY,
    queryFn: () => fetchCustomerInbox(token!),
    enabled: !!token,
    // While a connect popup is open, look every 2s so the card flips as soon as it is done.
    refetchInterval: q => (fast && !q.state.data?.connected ? 2_000 : 20_000),
  });
}
