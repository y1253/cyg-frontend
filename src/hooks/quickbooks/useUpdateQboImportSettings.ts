import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { updateQboImportSettings, type QboImportSettings } from '@/api/qboImport';
import { KEY } from '@/hooks/quickbooks/qboImportSettings';

export function useUpdateQboImportSettings() {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: QboImportSettings) => updateQboImportSettings(token!, data),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}
