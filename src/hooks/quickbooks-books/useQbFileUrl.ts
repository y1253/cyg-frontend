import { useEffect, useState } from 'react';
import { fetchQbFile, type QbFile } from '@/api/quickbooksReceipts';

/** After the page let go of it, a viewer or a new tab may still be reading it. */
const KEEP_MS = 5 * 60_000;

/** A file's bytes as a local address: the route needs the login, which an <img> cannot send. */
export function useQbFileUrl(
  companyId: number,
  file: Pick<QbFile, 'uploadId' | 'attachableId'>,
  transactionId?: number,
) {
  const { uploadId, attachableId } = file;
  const [state, setState] = useState<{ url: string | null; error: string | null }>({
    url: null,
    error: null,
  });
  useEffect(() => {
    let gone = false;
    let made: string | null = null;
    fetchQbFile(companyId, { uploadId, attachableId }, transactionId)
      .then((blob) => {
        if (gone) return;
        made = URL.createObjectURL(blob);
        setState({ url: made, error: null });
      })
      .catch((err: Error) => !gone && setState({ url: null, error: err.message }));
    return () => {
      gone = true;
      const url = made;
      if (url) setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
    };
  }, [companyId, uploadId, attachableId, transactionId]);
  return state;
}
