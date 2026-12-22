import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createTask } from '@/api/tasks';
import type { CreateTaskData } from '@/api/tasks';
import { useAuth } from '@/context/AuthContext';

export function useCreateTask() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTaskData) => createTask(token!, data),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });
}
