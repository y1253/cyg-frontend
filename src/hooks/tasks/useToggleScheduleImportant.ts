import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { toggleScheduleImportant } from '@/api/taskSchedules';

export function useToggleScheduleImportant(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => toggleScheduleImportant(token!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-schedules', companyId] });
    },
  });
}
