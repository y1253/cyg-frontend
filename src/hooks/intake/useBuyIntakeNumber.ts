import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buyIntakeNumber } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/intakeNumbers';

export function useBuyIntakeNumber() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof buyIntakeNumber>[1]) => buyIntakeNumber(token!, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
