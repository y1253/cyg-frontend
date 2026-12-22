import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { snoozeTodo } from '@/api/todos';

export function useSnoozeTodo(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, days }: { id: number; days: number }) => snoozeTodo(token!, id, days),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', companyId] });
    },
  });
}
