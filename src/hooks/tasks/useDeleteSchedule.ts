import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { deleteSchedule } from '@/api/taskSchedules';

export function useDeleteSchedule(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteSchedule(token!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-schedules', companyId] });
      qc.invalidateQueries({ queryKey: ['company', companyId] });
    },
  });
}
