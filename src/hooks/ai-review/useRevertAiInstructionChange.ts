import { useMutation, useQueryClient } from '@tanstack/react-query';
import { revertAiInstructionChange } from '@/api/aiInstructions';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiInstructions';

export function useRevertAiInstructionChange() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changeId: number) => revertAiInstructionChange(token!, changeId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
