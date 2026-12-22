import { useMutation, useQueryClient } from '@tanstack/react-query';
import { enableIntakeWhatsApp } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/intakeNumbers';

export function useEnableIntakeWhatsApp() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => enableIntakeWhatsApp(token!, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
