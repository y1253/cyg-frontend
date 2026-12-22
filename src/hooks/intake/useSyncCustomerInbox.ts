import { useMutation, useQueryClient } from '@tanstack/react-query';
import { syncCustomerInbox } from '@/api/customerInbox';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_INBOX_KEY } from '@/hooks/intake/customerInbox';

export function useSyncCustomerInbox() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => syncCustomerInbox(token!),
    // The sweep runs in the background; look again once it has had a moment.
    onSuccess: () => setTimeout(() => void qc.invalidateQueries({ queryKey: CUSTOMER_INBOX_KEY }), 4_000),
  });
}
