import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createSchedule, type CycleType } from '@/api/taskSchedules';

export function useCreateSchedule(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      taskId: number;
      companyId: number;
      cycle?: number;
      cycleType?: CycleType;
      cycleDay?: number;
      cycleNth?: number;
      note?: string;
      timeOfDay?: string;
    }) => createSchedule(token!, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['task-schedules', companyId] });
      qc.invalidateQueries({ queryKey: ['company', companyId] });
    },
  });
}
