import { useQuery } from '@tanstack/react-query';
import { fetchQbProducts } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';

export const useQbProducts = (companyId: number) =>
  useQuery({
    queryKey: [...qbKey(companyId), 'products'],
    queryFn: () => fetchQbProducts(companyId),
  });
