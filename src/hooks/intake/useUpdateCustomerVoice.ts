import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateCustomerVoice, type CustomerVoiceChange } from '@/api/customerVoice';
import { KEY } from '@/hooks/intake/customerVoice';

export function useUpdateCustomerVoice() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (change: CustomerVoiceChange) => updateCustomerVoice(token!, change),
    onSuccess: data => qc.setQueryData(KEY, data),
  });
}
