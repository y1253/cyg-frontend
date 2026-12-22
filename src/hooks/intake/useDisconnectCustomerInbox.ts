import { useMutation, useQueryClient } from '@tanstack/react-query';
import { disconnectCustomerInbox } from '@/api/customerInbox';
import { useAuth } from '@/context/AuthContext';
import { CUSTOMER_INBOX_KEY } from '@/hooks/intake/customerInbox';

export function useDisconnectCustomerInbox() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => disconnectCustomerInbox(token!),
    onSuccess: () => qc.invalidateQueries({ queryKey: CUSTOMER_INBOX_KEY }),
  });
}
