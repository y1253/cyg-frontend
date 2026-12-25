import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { qbKey } from './keys';

/** Opening a list made the server check QuickBooks: `useQbStatus` follows it from here. */
export function useQbChecking(companyId: number, pages: Array<{ checking: boolean }> | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (pages?.[0]?.checking)
      void qc.invalidateQueries({ queryKey: [...qbKey(companyId), 'status'] });
  }, [pages, qc, companyId]);
}
