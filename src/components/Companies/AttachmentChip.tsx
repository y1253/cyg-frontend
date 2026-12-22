import {
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Music,
  Video as VideoIcon,
  File as FileIcon,
} from 'lucide-react';
import { useAttachmentViewer } from './AttachmentViewerContext';
import { resolveKind, type AttachmentKind } from './attachment-kind';

// Icon element for an attachment kind, used by the compact chip. Returns an element
// (not a component reference) so it isn't treated as a component created in render.
function kindIcon(kind: AttachmentKind, className: string) {
  switch (kind) {
    case 'image':
      return <ImageIcon className={className} />;
    case 'audio':
      return <Music className={className} />;
    case 'video':
      return <VideoIcon className={className} />;
    case 'pdf':
      return <FileText className={className} />;
    case 'sheet':
      return <FileSpreadsheet className={className} />;
    default:
      return <FileIcon className={className} />;
  }
}

interface AttachmentChipProps {
  // Inline-disposition URL — opened in a new tab to preview outside the email.
  url: string;
  // Attachment-disposition URL — used by the hover download button.
  downloadUrl: string;
  mimeType: string;
  filename: string;
}

// A compact Gmail-style attachment pill for the inbox list row: a type icon + the
// filename. Clicking opens the file in a new tab (preview outside the email);
// hovering reveals an explicit download button. Clicks stop propagation so the
// surrounding email row doesn't open.
export function AttachmentChip({
  url,
  downloadUrl,
  mimeType,
  filename,
}: AttachmentChipProps) {
  const { open: openViewer } = useAttachmentViewer();
  const kind = resolveKind(mimeType, filename);
  return (
    <span className="group/chip relative inline-flex max-w-[11rem] items-center gap-1.5 rounded-full border bg-background py-1 pl-2 pr-1.5 text-xs text-foreground/80 transition-colors hover:bg-muted/60">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          // A browser can't show a spreadsheet in a tab (it would just download it),
          // so a sheet opens in the app's viewer instead.
          if (kind === 'sheet') {
            openViewer({ url, downloadUrl, mimeType, filename, kind: 'sheet' });
            return;
          }
          window.open(url, '_blank', 'noopener,noreferrer');
        }}
        title={`Open ${filename}`}
        className="flex min-w-0 items-center gap-1.5"
      >
        {kindIcon(kind, 'h-3.5 w-3.5 shrink-0 text-muted-foreground')}
        <span className="truncate">{filename}</span>
      </button>
      <a
        href={downloadUrl}
        download={filename}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        title={`Download ${filename}`}
        aria-label={`Download ${filename}`}
        className="shrink-0 rounded-full p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus:opacity-100 group-hover/chip:opacity-100"
      >
        <Download className="h-3.5 w-3.5" />
      </a>
    </span>
  );
}
