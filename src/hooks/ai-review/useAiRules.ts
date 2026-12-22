import { useQuery } from '@tanstack/react-query';
import { fetchAiRules, type AiRuleStatus } from '@/api/aiRules';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/ai-review/aiRules';

/** Firm-wide AI rules in one review state. ADMIN only. */
export function useAiRules(status: AiRuleStatus) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, status],
    queryFn: () => fetchAiRules(token!, status),
    enabled: !!token,
  });
}
