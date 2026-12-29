import { useState } from 'react';
import { Paperclip } from 'lucide-react';
import type { QbFilesOf } from '@/api/quickbooksReceipts';
import { QbFilesDialog } from './QbFilesDialog';

/** Request #74: how many files a name or a transaction has; a click shows them one by one. */
export function QbFileCount({
  companyId,
  count,
  of,
  title,
  canEdit,
}: {
  companyId: number;
  count: number;
  of: QbFilesOf;
  /** Whose files they are. */
  title: string;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const label = `${count} attachment${count === 1 ? '' : 's'}`;
  return (
    <>
      {count > 0 && (
        <button
          type="button"
          title={`Show ${label}`}
          aria-label={`Show ${label}`}
          className="inline-flex shrink-0 items-center gap-0.5 rounded px-1 text-xs text-muted-foreground tabular-nums hover:bg-muted hover:text-foreground"
          onClick={() => setOpen(true)}
        >
          <Paperclip className="size-3.5" />
          {count}
        </button>
      )}
      {open && (
        <QbFilesDialog
          companyId={companyId}
          of={of}
          title={title}
          canEdit={canEdit}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
