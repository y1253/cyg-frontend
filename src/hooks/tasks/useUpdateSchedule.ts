import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateSchedule, type CycleType, type AppTaskSchedule } from '@/api/taskSchedules';

export function useUpdateSchedule(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      cycle,
      cycleType,
      cycleDay,
      cycleNth,
      note,
      startDate,
      timeOfDay,
    }: {
      id: number;
      cycle?: number;
      cycleType?: CycleType;
      cycleDay?: number | null;
      cycleNth?: number | null;
      note?: string | null;
      startDate?: string | null;
      timeOfDay?: string;
    }) => updateSchedule(token!, id, { cycle, cycleType, cycleDay, cycleNth, note, startDate, timeOfDay }),
    onSuccess: (data) => {
      qc.setQueryData(
        ['task-schedules', companyId],
        (old: AppTaskSchedule[] | undefined) =>
          old ? old.map(s => (s.id === data.id ? { ...s, ...data } : s)) : old,
      );
      qc.invalidateQueries({ queryKey: ['task-schedules', companyId] });
      qc.invalidateQueries({ queryKey: ['company', companyId] });
    },
  });
}
