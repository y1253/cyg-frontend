import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteAiRule } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiRules';

export function useDeleteAiRule() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteAiRule(token!, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
