import { useQueryClient } from '@tanstack/react-query';

export const IMAGES_KEY = ['signature-images'];

/**
 * A company's own picker list, under the SAME prefix as the firm-wide one on purpose.
 *
 * Every existing firm-wide invalidation matches `['signature-images']` by prefix, so an
 * admin uploading or deleting a shared logo refreshes every open company picker with no
 * extra wiring — which is exactly right, since a firm-wide logo appears in all of them.
 */
export const companyImagesKey = (companyId: number) => [
  'signature-images',
  'company',
  companyId,
];

/** Only this company's cache is stale — no other company's resolution changed. */
export function useInvalidateCompany(companyId: number) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({
      queryKey: ['email-signature', 'company', companyId],
    });
    void qc.invalidateQueries({ queryKey: ['gmail-account'] });
  };
}
