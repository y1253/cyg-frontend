import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createSplit, editNames } from '@/api/customerNames';
import { useRefresh } from '@/hooks/customer-rules/rulesCatalog';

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
