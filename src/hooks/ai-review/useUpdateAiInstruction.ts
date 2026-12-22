import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateAiInstruction } from '@/api/aiInstructions';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiInstructions';

export function useUpdateAiInstruction() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number; text: string; reason?: string }) =>
      updateAiInstruction(token!, id, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
