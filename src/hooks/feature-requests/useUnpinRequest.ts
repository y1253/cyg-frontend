import { useMutation, useQueryClient } from '@tanstack/react-query';
import { unpinRequest } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { KEY, QUEUE_KEY } from '@/hooks/feature-requests/featureRequests';

export function useUnpinRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => unpinRequest(token!, id),
    onSuccess: (queue) => qc.setQueryData(QUEUE_KEY, queue),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
