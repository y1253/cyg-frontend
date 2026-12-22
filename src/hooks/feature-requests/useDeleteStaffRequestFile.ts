import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteStaffRequestFile } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

export function useDeleteStaffRequestFile() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fileId: number) => deleteStaffRequestFile(token!, fileId),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
