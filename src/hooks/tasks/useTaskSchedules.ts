import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchSchedulesByCompany } from '@/api/taskSchedules';

export function useTaskSchedules(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['task-schedules', companyId],
    queryFn: () => fetchSchedulesByCompany(token!, companyId),
    enabled: !!token,
  });
}
