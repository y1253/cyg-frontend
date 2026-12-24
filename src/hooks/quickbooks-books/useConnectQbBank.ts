import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createQbBankLink, exchangeQbBank, syncQbBank } from '@/api/quickbooksBooks';
import { loadPlaid, openPlaidLink } from '@/lib/plaid-link';
import { qbKey } from './keys';

/**
 * Opens Plaid Link for a bank of the COMPANY (internal app only). With `itemId`: sign in to that
 * bank again. Answers the connection's id, null when Link was closed.
 */
export function useConnectQbBank(companyId: number) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<number | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const connect = useCallback(
    async (itemId?: number): Promise<number | null> => {
      setError(null);
      setBusy(itemId ?? 'new');
      try {
        const [{ linkToken }] = await Promise.all([createQbBankLink(companyId, itemId), loadPlaid()]);
        const publicToken = await openPlaidLink(linkToken);
        if (!publicToken) return null;
        if (itemId) {
          await syncQbBank(itemId);
          return itemId;
        }
        return (await exchangeQbBank(companyId, publicToken)).id;
      } catch (err) {
        setError((err as Error).message);
        return null;
      } finally {
        setBusy(null);
        void qc.invalidateQueries({ queryKey: qbKey(companyId) });
      }
    },
    [companyId, qc],
  );
  return { connect, busy, error };
}
