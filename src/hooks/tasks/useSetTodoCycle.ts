import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { setTodoCycle } from '@/api/todos';

export function useSetTodoCycle(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cycle }: { id: number; cycle: number }) =>
      setTodoCycle(token!, id, cycle),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', companyId] });
      qc.invalidateQueries({ queryKey: ['task-schedules', companyId] });
    },
  });
}
