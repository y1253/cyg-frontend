import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import {
  addColumnOption,
  createCategory,
  createSplit,
  editNames,
  type CategoryType,
} from '@/api/customerNames';
import { namesFullKey } from './useCustomerNamesFull';

/** Everything a new category / option / split rule shows up in. */
function useRefresh(companyId: number) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: namesFullKey(companyId) });
    void qc.invalidateQueries({ queryKey: ['customer-names', companyId] });
    void qc.invalidateQueries({ queryKey: ['customer-rules', companyId] });
    void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
  };
}

/** step8 (2026-12-02): a new category of the book (made in QuickBooks too). */
export function useCreateCategory(companyId: number) {
  const { token } = useAuth();
  const refresh = useRefresh(companyId);
  return useMutation({
    mutationFn: (v: { name: string; type: CategoryType }) =>
      createCategory(token!, companyId, v),
    onSuccess: refresh,
  });
}

/** step8: one more option of a dropdown column (a class is made in QuickBooks too). */
export function useAddColumnOption(companyId: number) {
  const { token } = useAuth();
  const refresh = useRefresh(companyId);
  return useMutation({
    mutationFn: (v: { columnId: number; label: string }) =>
      addColumnOption(token!, companyId, v.columnId, v.label),
    onSuccess: refresh,
  });
}

/**
 * step8: split rules and groups — create (answers the new id), change, remove. A group's rules
 * join / leave it with `PATCH /agencies/:id {groupId}`, as on the customer site.
 */
export function useSplitRules(companyId: number) {
  const { token } = useAuth();
  const refresh = useRefresh(companyId);
  const create = useMutation({
    mutationFn: (v: { path: '/agencies' | '/split-groups'; body: object }) =>
      createSplit(token!, companyId, v.path, v.body),
  });
  const change = useMutation({
    mutationFn: (v: { method: 'PATCH' | 'DELETE'; path: string; body?: object }) =>
      editNames(token!, companyId, v.method, v.path, v.body ?? {}),
  });
  return { create, change, refresh };
}
