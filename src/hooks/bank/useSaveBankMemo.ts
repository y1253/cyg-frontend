import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { saveBankMemo, type BankTransactionPage } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

/**
 * step11 part 6 (2026-11-29): a transaction's own description, shown at once (rolled back on
 * a refusal). '' = back to the bank's. The customer API sends it to QuickBooks.
 */
export function useSaveBankMemo(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const put = (id: number, row: (r: BankTransactionPage['rows'][number]) => typeof r) =>
    qc.setQueriesData<InfiniteData<BankTransactionPage>>(
      { queryKey: [...key(companyId), 'page'] },
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((p) => ({
            ...p,
            rows: p.rows.map((r) => (r.id === id ? row(r) : r)),
          })),
        },
    );
  const apply = (memo: string | null) => (r: BankTransactionPage['rows'][number]) => {
    const bank = r.bankDescription ?? r.description;
    return memo
      ? { ...r, description: memo, bankDescription: bank }
      : { ...r, description: bank, bankDescription: null };
  };
  return useMutation({
    mutationFn: (v: { id: number; memo: string }) =>
      saveBankMemo(token!, companyId, v.id, v.memo),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: [...key(companyId), 'page'] });
      const before = qc.getQueriesData<InfiniteData<BankTransactionPage>>({
        queryKey: [...key(companyId), 'page'],
      });
      put(v.id, apply(v.memo.trim() || null));
      return { before };
    },
    onError: (_err, _v, ctx) => {
      for (const [k, data] of ctx?.before ?? []) qc.setQueryData(k, data);
    },
    onSuccess: (res, v) => put(v.id, apply(res.memo)),
  });
}
