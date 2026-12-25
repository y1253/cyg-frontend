import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createQbCategory, type QbOptions } from '@/api/quickbooksBooks';
import type { CategoryType } from '@/api/customerNames';
import { qbOptionsKey } from './useQbOptions';

/** step11: a new category, made in QuickBooks at once; every category list has it right away. */
export function useCreateQbCategory(companyId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { name: string; type: CategoryType }) => createQbCategory(companyId, v),
    onSuccess: ({ name, type }) => {
      const key = qbOptionsKey(companyId);
      qc.setQueryData<QbOptions>(key, (o) =>
        !o || o.categories.some((c) => c.name === name)
          ? o
          : {
              ...o,
              categories: [...o.categories, { name, type }].sort((a, b) =>
                a.name.localeCompare(b.name),
              ),
            },
      );
      void qc.invalidateQueries({ queryKey: key });
    },
  });
}
