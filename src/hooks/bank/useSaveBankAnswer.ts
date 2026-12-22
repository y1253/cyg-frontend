import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { saveBankAnswer, type BankCell, type BankTransactionPage } from '@/api/bankTransactions';
import { key } from '@/hooks/bank/bankTransactions';

/** Writes a row's cells into every loaded page. */
function putCells(
  qc: ReturnType<typeof useQueryClient>,
  companyId: number,
  id: number,
  cells: (old: Record<number, BankCell>) => Record<number, BankCell>,
) {
  qc.setQueriesData<InfiniteData<BankTransactionPage>>(
    { queryKey: [...key(companyId), 'page'] },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((p) => ({
          ...p,
          rows: p.rows.map((r) => (r.id === id ? { ...r, custom: cells(r.custom ?? {}) } : r)),
        })),
      },
  );
}

/**
 * step11 part 4: one cell, shown at once (rolled back with the server's reason on a refusal).
 * The customer API checks it and sends it to QuickBooks.
 */
export function useSaveBankAnswer(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: number;
      columnId: number;
      value: string | null;
      dropDownId: number | null;
      label: string | null;
    }) =>
      saveBankAnswer(token!, companyId, v.id, v.columnId, {
        value: v.value,
        dropDownId: v.dropDownId,
      }),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: [...key(companyId), 'page'] });
      const before = qc.getQueriesData<InfiniteData<BankTransactionPage>>({
        queryKey: [...key(companyId), 'page'],
      });
      putCells(qc, companyId, v.id, (old) => {
        const next = { ...old };
        if (v.value === null && v.dropDownId === null) delete next[v.columnId];
        else next[v.columnId] = { value: v.label ?? v.value, dropDownId: v.dropDownId };
        return next;
      });
      return { before };
    },
    onError: (_err, _v, ctx) => {
      for (const [k, data] of ctx?.before ?? []) qc.setQueryData(k, data);
    },
    onSuccess: (cells, v) => putCells(qc, companyId, v.id, () => cells),
  });
}
