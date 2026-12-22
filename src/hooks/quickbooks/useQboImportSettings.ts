import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchQboImportSettings } from '@/api/qboImport';
import { KEY } from '@/hooks/quickbooks/qboImportSettings';

/** step11 part 2: does the AI review the QuickBooks import (and ask the admin)? */
export function useQboImportSettings() {
  const { token } = useAuth();
  return useQuery({
    queryKey: KEY,
    queryFn: () => fetchQboImportSettings(token!),
    enabled: !!token,
  });
}
