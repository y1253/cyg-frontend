import { useQuery } from '@tanstack/react-query';
import { fetchQbFiles, type QbFilesOf } from '@/api/quickbooksReceipts';
import { qbKey } from './keys';

/** Request #75: every file under a name, or on one transaction. */
export function useQbFiles(companyId: number, of: QbFilesOf) {
  return useQuery({
    queryKey: [...qbKey(companyId), 'files', of],
    queryFn: () => fetchQbFiles(companyId, of),
  });
}
