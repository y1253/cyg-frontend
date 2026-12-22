import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchLinks } from '@/api/links';

export function useLinks(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['links', companyId],
    queryFn: () => fetchLinks(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
