import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchPhoneAudio, type PhoneAudio } from '@/api/phoneAudio';
import { KEY } from '@/hooks/phone/phoneAudio';

export function usePhoneAudio() {
  const { token } = useAuth();
  return useQuery<PhoneAudio[]>({
    queryKey: KEY,
    queryFn: () => fetchPhoneAudio(token!),
    enabled: !!token,
  });
}
