import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { editNames } from '@/api/customerNames';
import { namesFullKey } from '@/hooks/customer-rules/customerNamesFull';

/** One change of a name's settings; every route answers the fresh view. */
export function useEditNames(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      method: 'PUT' | 'POST' | 'PATCH' | 'DELETE';
      path: string;
      body: object;
    }) => editNames(token!, companyId, v.method, v.path, v.body),
    // 2026-12-01: the list is paged (`useNamesPages`, under this prefix) — refetch the loaded pages.
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: namesFullKey(companyId) });
      void qc.invalidateQueries({ queryKey: ['customer-names', companyId] });
      void qc.invalidateQueries({ queryKey: ['customer-rules', companyId] });
      void qc.invalidateQueries({ queryKey: ['bank-transactions', companyId] });
    },
  });
}
