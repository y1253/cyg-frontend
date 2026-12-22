import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCompanySignature } from '@/api/emailSignature';

export function useCompanySignature(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['email-signature', 'company', companyId],
    queryFn: () => fetchCompanySignature(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
