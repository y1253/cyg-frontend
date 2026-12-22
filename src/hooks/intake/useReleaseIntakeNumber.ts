import { useMutation, useQueryClient } from '@tanstack/react-query';
import { releaseIntakeNumber } from '@/api/intakeNumbers';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/intakeNumbers';

export function useReleaseIntakeNumber() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, deferIfLocked = false }: { id: number; deferIfLocked?: boolean }) =>
      releaseIntakeNumber(token!, id, deferIfLocked),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
