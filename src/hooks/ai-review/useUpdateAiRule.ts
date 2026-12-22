import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateAiRule } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiRules';

export function useUpdateAiRule() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; text?: string; status?: 'ACTIVE' | 'REJECTED' }) =>
      updateAiRule(token!, id, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
