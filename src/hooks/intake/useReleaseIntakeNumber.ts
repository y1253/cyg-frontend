import { useMutation, useQueryClient } from '@tanstack/react-query';
import { releaseIntakeNumber, type NumberLine } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { numbersKey } from '@/hooks/intake/intakeNumbers';

export function useReleaseIntakeNumber(line: NumberLine = 'intake') {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, deferIfLocked = false }: { id: number; deferIfLocked?: boolean }) =>
      releaseIntakeNumber(token!, line, id, deferIfLocked),
    onSettled: () => queryClient.invalidateQueries({ queryKey: numbersKey(line) }),
  });
}
