import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { bankReconnected, createBankLinkToken, exchangeBankToken, type BankItem } from '@/api/bankFeeds';
import { loadPlaid, openPlaidLink } from '@/lib/plaid-link';
import { key } from '@/hooks/bank/bankFeeds';

/**
 * Opens Plaid Link. Without `itemId`: a new bank, exchanged on success (the answer is the
 * new connection, whose start dates are asked next). With `itemId`: sign in again, or —
 * with `chooseAccounts` — pick its shared accounts again.
 */
export function useConnectBank(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<number | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(
    async (itemId?: number, chooseAccounts = false): Promise<BankItem | null> => {
      if (!token) return null;
      setError(null);
      setBusy(itemId ?? 'new');
      try {
        // Load the script in parallel with the token so Link opens as soon as both are in.
        const [{ linkToken }] = await Promise.all([
          createBankLinkToken(token, companyId, itemId, chooseAccounts),
          loadPlaid(),
        ]);
        const publicToken = await openPlaidLink(linkToken);
        if (!publicToken) return null;
        return itemId
          ? await bankReconnected(token, companyId, itemId)
          : await exchangeBankToken(token, companyId, publicToken);
      } catch (err) {
        setError((err as Error).message);
        return null;
      } finally {
        setBusy(null);
        void qc.invalidateQueries({ queryKey: key(companyId) });
      }
    },
    [token, companyId, qc],
  );

  return { connect, busy, error };
}
