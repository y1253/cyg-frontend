import { useQuery } from '@tanstack/react-query';
import { fetchDeletedCompanies } from '@/api/companies';
import { useAuth } from '@/context/AuthContext';

export function useDeletedCompanies() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['companies', 'deleted'],
    queryFn: () => fetchDeletedCompanies(token!),
    enabled: !!token,
  });
}
