import { useQuery } from '@tanstack/react-query';
import { fetchSupportConversations } from '@/api/aiSupport';
import { useAuth } from '@/context/AuthContext';
import { useBackstop } from '@/lib/realtime-status';

/** The company owner's conversations with the AI, newest first (topic `ai-support`). */
export function useSupportConversations(companyId: number, active = true) {
  const { token } = useAuth();
  const pollMs = useBackstop(30_000);
  return useQuery({
    queryKey: ['ai-support-conversations', companyId],
    queryFn: () => fetchSupportConversations(token!, companyId),
    enabled: !!token && !!companyId && active,
    refetchInterval: active ? pollMs : false,
  });
}
