import { useState } from 'react';
import { X } from 'lucide-react';
import type { QbMergeResult } from '@/api/quickbooksBooks';

/** How the last merge ended, until it is closed. */
export function QbMergeResultNote({ result }: { result: QbMergeResult | null }) {
  const [closed, setClosed] = useState<string | null>(null);
  if (!result || closed === result.finishedAt) return null;
  return (
    <div className="flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
      <div className="min-w-0 flex-1 break-words">
        <p>
          {result.from} was merged into {result.into}: {result.moved} transaction
          {result.moved === 1 ? '' : 's'} moved
          {result.closed ? ', and the old name is inactive in QuickBooks.' : '.'}
        </p>
        {result.notes.length > 0 && (
          <ul className="list-disc pl-5 text-xs text-muted-foreground">
            {result.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" aria-label="Close" onClick={() => setClosed(result.finishedAt)}>
        <X className="size-4 text-muted-foreground" />
      </button>
    </div>
  );
}
