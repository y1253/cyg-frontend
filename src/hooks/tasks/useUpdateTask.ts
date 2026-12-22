import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateTask } from '@/api/tasks';
import type { UpdateTaskData } from '@/api/tasks';
import { useAuth } from '@/context/AuthContext';

export function useUpdateTask() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTaskData }) =>
      updateTask(token!, id, data),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });
}
