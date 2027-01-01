import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveSupportSettings, type SupportSettings } from '@/api/aiSupport';
import { useAuth } from '@/context/AuthContext';
import { supportSettingsKey } from './useSupportSettings';

export function useSaveSupportSettings(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<SupportSettings>) => saveSupportSettings(token!, companyId, data),
    onSuccess: (saved) => qc.setQueryData(supportSettingsKey(companyId), saved),
  });
}
