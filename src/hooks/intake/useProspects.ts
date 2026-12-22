import { useQuery } from '@tanstack/react-query';
import { fetchProspects } from '@/api/prospects';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/prospects';

/** step12f: phones with no account the AI salesperson talked to. ADMIN only. */
export function useProspects() {
  const { token } = useAuth();
  return useQuery({ queryKey: KEY, queryFn: () => fetchProspects(token!), enabled: !!token, refetchInterval: 60_000 });
}
