import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchQboPull, startQboPull } from '@/api/qboImport';

/**
 * step11 part 8 (2026-11-30): "Sync from QuickBooks" of one company — polled every 3 s while
 * it runs; when it finishes, the Bank tab and the Rules tab read the books again.
 */
export function useQboPull(companyId: number, enabled: boolean) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['qbo-pull', companyId],
    queryFn: () => fetchQboPull(token!, companyId),
    enabled: enabled && !!token,
    refetchInterval: (q) => (q.state.data?.running ? 3000 : false),
  });
  const start = useMutation({
    mutationFn: () => startQboPull(token!, companyId),
    onSuccess: (data) => qc.setQueryData(['qbo-pull', companyId], data),
  });
  const wasRunning = useRef(false);
  const running = !!query.data?.running;
  useEffect(() => {
    if (wasRunning.current && !running) {
      for (const key of [
        'bank-transactions',
        'customer-names',
        'customer-names-full',
        'customer-rules',
      ])
        void qc.invalidateQueries({ queryKey: [key, companyId] });
    }
    wasRunning.current = running;
  }, [running, qc, companyId]);
  return { status: query.data, start };
}
