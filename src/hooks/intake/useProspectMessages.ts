import { useQuery } from '@tanstack/react-query';
import { fetchProspectMessages } from '@/api/prospects';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/intake/prospects';

/** One prospect's whole conversation (texts and calls), oldest first. */
export function useProspectMessages(id: number | null) {
  const { token } = useAuth();
  return useQuery({
    queryKey: [...KEY, id, 'messages'],
    queryFn: () => fetchProspectMessages(token!, id!),
    enabled: !!token && id !== null,
  });
}
