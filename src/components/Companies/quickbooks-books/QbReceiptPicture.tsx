import { Loader2 } from 'lucide-react';
import { useAttachmentViewer } from '@/components/Companies/AttachmentViewerContext';
import type { QbReceipt } from '@/api/quickbooksReceipts';
import { useQbFileUrl } from '@/hooks/quickbooks-books/useQbFileUrl';

/** The receipt itself, beside what was read off it. */
export function QbReceiptPicture({ companyId, file }: { companyId: number; file: QbReceipt['file'] }) {
  const { url, error } = useQbFileUrl(companyId, { uploadId: file.uploadId, attachableId: null });
  const { open } = useAttachmentViewer();
  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!url)
    return (
      <div className="flex h-64 items-center justify-center rounded-md border bg-muted/40">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  if (file.mimeType === 'application/pdf')
    return (
      <iframe
        src={url}
        title={file.filename}
        className="h-[50vh] w-full rounded-md border bg-white md:h-[70vh]"
      />
    );
  return (
    <button
      type="button"
      title="Open it large"
      className="flex max-h-[50vh] cursor-zoom-in items-start justify-center overflow-hidden rounded-md border bg-muted/40 md:max-h-[70vh]"
      onClick={() =>
        open({ url, mimeType: file.mimeType, filename: file.filename, kind: 'image' })
      }
    >
      <img src={url} alt={file.filename} className="max-h-[50vh] object-contain md:max-h-[70vh]" />
    </button>
  );
}
