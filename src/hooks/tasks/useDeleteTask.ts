import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteTask } from '@/api/tasks';
import { useAuth } from '@/context/AuthContext';

export function useDeleteTask() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTask(token!, id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });
}
