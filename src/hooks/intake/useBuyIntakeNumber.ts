import { useMutation, useQueryClient } from '@tanstack/react-query';
import { buyIntakeNumber, type NumberLine } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { numbersKey } from '@/hooks/intake/intakeNumbers';

export function useBuyIntakeNumber(line: NumberLine = 'intake') {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof buyIntakeNumber>[2]) => buyIntakeNumber(token!, line, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: numbersKey(line) }),
  });
}
