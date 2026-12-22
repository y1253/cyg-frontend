import { useQuery } from '@tanstack/react-query';
import { fetchAiInstructionChanges } from '@/api/aiInstructions';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiInstructions';

/** The latest changes to them — the strong AI's own edits first among them. */
export function useAiInstructionChanges() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'changes'],
    queryFn: () => fetchAiInstructionChanges(token!),
    enabled: !!token,
  });
}
