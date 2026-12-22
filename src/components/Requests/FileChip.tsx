import type { ReactNode } from 'react';
import { FileText, ImageIcon, X } from 'lucide-react';
import { formatBytes } from '@/components/Companies/message-utils';

interface FileChipProps {
  name: string;
  mime: string;
  size: number;
  href?: string;
  onRemove?: () => void;
}

export function FileChip({
  name,
  mime,
  size,
  href,
  onRemove,
}: FileChipProps) {
  const Icon = mime.startsWith('image/') ? ImageIcon : FileText;
  const label: ReactNode = (
    <>
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
      <span className="shrink-0 text-muted-foreground">{formatBytes(size)}</span>
    </>
  );
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md border bg-slate-50 py-0.5 pr-1 pl-2 text-xs">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          title={`Open ${name}`}
          className="inline-flex min-w-0 items-center gap-1 hover:underline"
        >
          {label}
        </a>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-1">{label}</span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          title={`Remove ${name}`}
          className="rounded p-0.5 text-muted-foreground hover:bg-slate-200 hover:text-destructive"
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}
