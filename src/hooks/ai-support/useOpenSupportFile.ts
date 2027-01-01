import { useMutation } from '@tanstack/react-query';
import { openChannelFile } from '@/api/companyFiles';
import { useAuth } from '@/context/AuthContext';

/** Opens a file the owner sent in a new tab. */
export function useOpenSupportFile(companyId: number) {
  const { token } = useAuth();
  return useMutation({
    mutationFn: (id: number) => openChannelFile(token!, companyId, { kind: 'support_file', id }),
  });
}
