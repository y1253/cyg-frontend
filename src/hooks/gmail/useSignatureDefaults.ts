import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchSignatureDefaults } from '@/api/emailSignature';

export function useSignatureDefaults() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['email-signature', 'defaults'],
    queryFn: () => fetchSignatureDefaults(token!),
    enabled: !!token,
  });
}
