import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchStaffRequestChat, sendStaffRequestChat } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

const chatKey = (requestId: number) => [...STAFF_REQUESTS_KEY, 'chat', requestId] as const;

/** step11 (2026-12-28): a staff asker's private chat with the team on their request. */
export function useStaffRequestChat(requestId: number, enabled: boolean) {
  const { token } = useAuth();
  return useQuery({
    queryKey: chatKey(requestId),
    queryFn: () => fetchStaffRequestChat(token!, requestId),
    enabled: !!token && enabled,
  });
}

export function useSendStaffRequestChat(requestId: number) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => sendStaffRequestChat(token!, requestId, text),
    onSuccess: (thread) => queryClient.setQueryData(chatKey(requestId), thread),
    onSettled: () => queryClient.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
