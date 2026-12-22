import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { createDataSource, deleteDataSource, updateDataSource, type DataSource, type DataSourceInput } from '@/api/dataSources';

/** Every write answers with the whole list — written straight into the cache. */
export function useDataSourceActions(companyId: number) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const onSuccess = (rows: DataSource[]) => qc.setQueryData(['data-sources', companyId], rows);
  const create = useMutation({
    mutationFn: (input: DataSourceInput) => createDataSource(token!, companyId, input),
    onSuccess,
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<DataSourceInput> }) =>
      updateDataSource(token!, companyId, id, input),
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (id: number) => deleteDataSource(token!, companyId, id),
    onSuccess,
  });
  return { create, update, remove };
}
