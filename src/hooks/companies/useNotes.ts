import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchNotes } from '@/api/notes';

export function useNotes(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['notes', companyId],
    queryFn: () => fetchNotes(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
