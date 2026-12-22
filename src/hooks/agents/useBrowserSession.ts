import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBrowserSession } from '@/api/agents';

/** One session with every step it took. */
export function useBrowserSession(companyId: number, agentId: number, sessionId: number | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['agent-browser-sessions', companyId, agentId, sessionId],
    queryFn: () => fetchBrowserSession(token!, companyId, agentId, sessionId!),
    enabled: !!token && !!companyId && sessionId !== null,
  });
}
