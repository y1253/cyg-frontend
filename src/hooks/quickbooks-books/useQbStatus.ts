import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchQbStatus, type QbBooksStatus } from '@/api/quickbooksBooks';
import { qbKey } from './keys';

const isBusy = (s: QbBooksStatus | undefined): boolean =>
  !!s?.run?.running || !!s?.job || !!s?.checking;

/** Polled while QuickBooks is being read or transactions are still being updated. */
export function useQbStatus(companyId: number, enabled = true) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [...qbKey(companyId), 'status'],
    queryFn: () => fetchQbStatus(companyId),
    enabled: enabled && !!companyId,
    refetchInterval: (q) => (isBusy(q.state.data) ? 2000 : false),
  });
  const busy = isBusy(query.data);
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
