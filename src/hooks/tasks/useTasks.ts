import { useQuery } from '@tanstack/react-query';
import { fetchTasks } from '@/api/tasks';
import { useAuth } from '@/context/AuthContext';

export function useTasks() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['tasks'],
    queryFn: () => fetchTasks(token!),
    enabled: !!token,
  });
}
