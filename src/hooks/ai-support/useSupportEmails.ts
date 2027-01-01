import { useQuery } from '@tanstack/react-query';
import { fetchSupportEmails } from '@/api/aiSupport';
import { useAuth } from '@/context/AuthContext';

export function useSupportEmails() {
  const { token } = useAuth();
  return useQuery({
    queryKey: ['ai-support-emails'],
    queryFn: () => fetchSupportEmails(token!),
    enabled: !!token,
  });
}
