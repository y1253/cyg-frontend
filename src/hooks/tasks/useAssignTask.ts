import { useMutation, useQueryClient } from '@tanstack/react-query';
import { assignTask } from '@/api/tasks';
import type { AssignTaskData } from '@/api/tasks';
import { useAuth } from '@/context/AuthContext';

export function useAssignTask() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, data }: { taskId: number; data: AssignTaskData }) =>
      assignTask(token!, taskId, data),
    onSuccess: (_r, { data }) => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      void queryClient.invalidateQueries({ queryKey: ['company', data.companyId] });
    },
  });
}
