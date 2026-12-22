import { useQuery } from '@tanstack/react-query';
import { fetchAiRulePendingCount } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiRules';

/** How many proposals wait for review — the Customer site tab's badge. */
export function useAiRulePendingCount() {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'pending-count'],
    queryFn: () => fetchAiRulePendingCount(token!),
    enabled: !!token,
    staleTime: 60_000,
  });
}
