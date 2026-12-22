import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteStaffRequest } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

export function useDeleteStaffRequest() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteStaffRequest(token!, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
