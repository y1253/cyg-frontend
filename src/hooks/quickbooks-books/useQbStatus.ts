import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchQbStatus } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

/** Polled while QuickBooks is being read or transactions are still being updated. */
export function useQbStatus(companyId: number, enabled = true) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [...qbKey(companyId), 'status'],
    queryFn: () => fetchQbStatus(companyId),
    enabled: enabled && !!companyId,
    refetchInterval: (q) => (q.state.data?.run?.running || q.state.data?.job ? 2000 : false),
  });
  const busy = !!query.data?.run?.running || !!query.data?.job;
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy) {
      void qc.invalidateQueries({ queryKey: qbKey(companyId) });
      void qc.invalidateQueries({ queryKey: ['quickbooks', companyId] });
    }
    wasBusy.current = busy;
  }, [busy, qc, companyId]);
  return query;
}
