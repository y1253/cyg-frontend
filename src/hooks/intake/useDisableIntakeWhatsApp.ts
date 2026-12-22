import { useMutation, useQueryClient } from '@tanstack/react-query';
import { disableIntakeWhatsApp } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/intakeNumbers';

export function useDisableIntakeWhatsApp() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => disableIntakeWhatsApp(token!, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
