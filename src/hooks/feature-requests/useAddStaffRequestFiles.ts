import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addStaffRequestFiles } from '@/api/staffRequests';
import { useAuth } from '@/context/AuthContext';
import { STAFF_REQUESTS_KEY } from '@/hooks/feature-requests/staffRequests';

export function useAddStaffRequestFiles() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, files }: { requestId: number; files: File[] }) =>
      addStaffRequestFiles(token!, requestId, files),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_REQUESTS_KEY }),
  });
}
