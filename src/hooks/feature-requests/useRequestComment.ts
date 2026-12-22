import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addRequestComment, removeRequestComment } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY } from '@/hooks/feature-requests/featureRequests';

/** step8 (2026-12-20, request #36): add / remove a team comment (every asker is told of a new one). */
export function useRequestComment() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; text: string } | { id: number; removeId: number }) =>
      'removeId' in v ? removeRequestComment(token!, v.id, v.removeId) : addRequestComment(token!, v.id, v.text),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
