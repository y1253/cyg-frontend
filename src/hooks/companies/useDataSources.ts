import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchDataSources } from '@/api/dataSources';

/** step11: the company's "Where the data is" rows. */
export function useDataSources(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['data-sources', companyId],
    queryFn: () => fetchDataSources(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
