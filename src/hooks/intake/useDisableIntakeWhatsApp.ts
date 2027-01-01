import { useMutation, useQueryClient } from '@tanstack/react-query';
import { disableIntakeWhatsApp, type NumberLine } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { numbersKey } from '@/hooks/intake/intakeNumbers';

export function useDisableIntakeWhatsApp(line: NumberLine = 'intake') {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => disableIntakeWhatsApp(token!, line, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: numbersKey(line) }),
  });
}
