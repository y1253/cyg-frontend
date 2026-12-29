import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sendRequestChat } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/** step11 (2026-12-28): an admin writes to ONE asker privately. */
export function useSendRequestChat(linkId: number) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => sendRequestChat(token!, linkId, text),
    onSuccess: (thread) => queryClient.setQueryData([...KEY, 'chat', linkId], thread),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
