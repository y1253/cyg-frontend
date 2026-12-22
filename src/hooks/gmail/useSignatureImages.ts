import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchSignatureImages } from '@/api/emailSignature';
import { IMAGES_KEY } from '@/hooks/gmail/emailSignature';

// ── The logo library ────────────────────────────────────────────────────────

/** The FIRM-WIDE library: the /admin/company-settings card and the defaults picker. */
export function useSignatureImages() {
  const { token } = useAuth();
  return useQuery({
    queryKey: IMAGES_KEY,
    queryFn: () => fetchSignatureImages(token!),
    enabled: !!token,
  });
}
