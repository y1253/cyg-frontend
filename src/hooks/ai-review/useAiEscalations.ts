import { useQuery } from '@tanstack/react-query';
import { fetchAiEscalations } from '@/api/aiInstructions';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiInstructions';

/** Complaints handed to the strong AI; polls while one is still being checked. */
export function useAiEscalations() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'escalations'],
    queryFn: () => fetchAiEscalations(token!),
    enabled: !!token,
    refetchInterval: (q) => (q.state.data?.some((e) => e.verdict === 'RUNNING') ? 10_000 : false),
  });
}
