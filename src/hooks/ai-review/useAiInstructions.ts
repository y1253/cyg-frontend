import { useQuery } from '@tanstack/react-query';
import { fetchAiInstructions } from '@/api/aiInstructions';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiInstructions';

/** Every live AI instruction block, the strong AI's included. ADMIN only. */
export function useAiInstructions() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'list'],
    queryFn: () => fetchAiInstructions(token!),
    enabled: !!token,
  });
}
