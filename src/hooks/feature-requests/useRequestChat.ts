import { useQuery } from '@tanstack/react-query';
import { fetchRequestChat } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/**
 * step11 (2026-12-28): one asker's private chat with the team (ADMIN). Reading it marks their
 * replies read, so the list and the badge are refreshed once it loads.
 */
export function useRequestChat(linkId: number, enabled: boolean) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, 'chat', linkId],
    queryFn: () => fetchRequestChat(token!, linkId),
    enabled: !!token && enabled,
    refetchInterval: enabled ? 20_000 : false,
  });
}
