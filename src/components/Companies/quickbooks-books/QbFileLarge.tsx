import { Download, FileText, Loader2 } from 'lucide-react';
import { SheetPreview } from '@/components/Companies/SheetPreview';
import { resolveKind } from '@/components/Companies/attachment-kind';
import type { QbNameFile } from '@/api/quickbooksReceipts';
import { useQbFileUrl } from '@/hooks/quickbooks-books/useQbFileUrl';

/** One file, large. Give it a `key` per file: each loads its own bytes. */
export function QbFileLarge({ companyId, file }: { companyId: number; file: QbNameFile }) {
  const { url, error } = useQbFileUrl(companyId, file, file.transaction.id);
  const mimeType = file.mimeType ?? '';
  const kind = resolveKind(mimeType, file.filename);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex h-[50dvh] items-center justify-center overflow-auto rounded-md border bg-muted/40">
        {error ? (
          <p className="p-4 text-sm text-destructive">{error}</p>
        ) : !url ? (
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        ) : kind === 'image' ? (
          <img src={url} alt={file.filename} className="max-h-full max-w-full object-contain" />
        ) : kind === 'pdf' ? (
          <iframe src={url} title={file.filename} className="size-full bg-white" />
        ) : kind === 'sheet' ? (
          <SheetPreview url={url} mimeType={mimeType} filename={file.filename} />
        ) : (
          <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-8" /> Download it to see it.
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate font-medium" title={file.filename}>
          {file.filename}
        </span>
        {url && (
          <a
            href={url}
            download={file.filename}
            className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <Download className="size-3.5" /> Download
          </a>
        )}
      </div>
    </div>
  );
}
