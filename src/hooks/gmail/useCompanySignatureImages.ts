import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchCompanySignatureImages } from '@/api/emailSignature';
import { companyImagesKey } from '@/hooks/gmail/emailSignature';

/** What one company's picker may offer: the firm-wide logos plus its own. */
export function useCompanySignatureImages(companyId: number) {
  const { token } = useAuth();
  return useQuery({
    queryKey: companyImagesKey(companyId),
    queryFn: () => fetchCompanySignatureImages(token!, companyId),
    enabled: !!token && !!companyId,
  });
}
