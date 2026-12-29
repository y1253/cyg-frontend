import { Download, FileText, ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { useAttachmentViewer } from '@/components/Companies/AttachmentViewerContext';
import { resolveKind } from '@/components/Companies/attachment-kind';
import type { QbFile } from '@/api/quickbooksReceipts';
import { useQbFileUrl } from '@/hooks/quickbooks-books/useQbFileUrl';

/** One file of a transaction: a picture shows itself, a click opens it large. */
export function QbFileTile({
  companyId,
  transactionId,
  file,
  onRemove,
}: {
  companyId: number;
  transactionId?: number;
  file: Pick<QbFile, 'uploadId' | 'attachableId' | 'filename' | 'mimeType'>;
  /** Management: takes it off the transaction. */
  onRemove?: () => void;
}) {
  const { url, error } = useQbFileUrl(companyId, file, transactionId);
  const { open } = useAttachmentViewer();
  const mimeType = file.mimeType ?? '';
  const kind = resolveKind(mimeType, file.filename);
  const viewable = kind === 'image' || kind === 'pdf' || kind === 'sheet';
  const Icon = kind === 'image' ? ImageIcon : FileText;
  const inside =
    kind === 'image' && url ? (
      <img src={url} alt={file.filename} className="h-24 w-full rounded-t-md object-cover" />
    ) : (
      <span className="flex h-24 w-full items-center justify-center rounded-t-md bg-muted">
        {!url && !error ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        ) : (
          <Icon className="size-7 text-muted-foreground" />
        )}
      </span>
    );
  return (
    <div className="w-32 overflow-hidden rounded-md border bg-background">
      {viewable ? (
        <button
          type="button"
          className="block w-full cursor-zoom-in disabled:cursor-default"
          title={`Open ${file.filename}`}
          disabled={!url}
          onClick={() => url && open({ url, mimeType, filename: file.filename, kind })}
        >
          {inside}
        </button>
      ) : (
        inside
      )}
      <div className="flex items-center gap-1 px-2 py-1">
        <span className="min-w-0 flex-1 truncate text-xs" title={error ?? file.filename}>
          {error ? <span className="text-destructive">{error}</span> : file.filename}
        </span>
        {url && (
          <a
            href={url}
            download={file.filename}
            title={`Download ${file.filename}`}
            aria-label={`Download ${file.filename}`}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Download className="size-3.5" />
          </a>
        )}
        {onRemove && (
          <button
            type="button"
            title={`Remove ${file.filename}`}
            aria-label={`Remove ${file.filename}`}
            className="shrink-0 text-muted-foreground hover:text-destructive"
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
