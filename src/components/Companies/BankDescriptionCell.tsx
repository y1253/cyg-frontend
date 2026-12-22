import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import type { BankTransactionRow } from '@/api/bankTransactions';
import { useSaveBankMemo } from '@/hooks/bank/useSaveBankMemo';
import { cn } from '@/lib/utils';

/**
 * step11 part 6 (2026-11-29): a transaction's description on the Bank transactions tab — its
 * own (QuickBooks' memo) else the bank's. Management types over it in place (Enter / leaving
 * the field saves, Escape cancels); "Back to the bank's text" removes its own. The bank's
 * text itself never changes (rules match it). QuickBooks follows through the customer API.
 */
export function BankDescriptionCell({
  companyId,
  row,
  canEdit,
}: {
  companyId: number;
  row: BankTransactionRow;
  canEdit: boolean;
}) {
  const save = useSaveBankMemo(companyId);
  const [draft, setDraft] = useState<string | null>(null);
  const own = row.bankDescription !== null;
  const shown = row.description;

  if (!canEdit) {
    return (
      <span className="line-clamp-2 text-sm" title={row.bankDescription ?? undefined}>
        {shown}
      </span>
    );
  }

  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next === shown.trim()) return;
    save.mutate({ id: row.id, memo: next });
  };

  return (
    <div className="flex min-w-48 flex-col gap-0.5">
      {draft === null ? (
        <button
          type="button"
          className={cn(
            'line-clamp-2 rounded px-1 text-left text-sm hover:bg-muted',
            own && 'font-medium',
          )}
          title={own ? `Bank's text: ${row.bankDescription}` : 'Click to change the description'}
          onClick={() => setDraft(shown)}
        >
          {shown}
        </button>
      ) : (
        <Input
          autoFocus
          value={draft}
          maxLength={512}
          className="h-8 text-sm"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') setDraft(null);
          }}
        />
      )}
      {own && draft === null && (
        <button
          type="button"
          className="inline-flex items-center gap-1 self-start px-1 text-[11px] text-muted-foreground hover:text-foreground"
          disabled={save.isPending}
          onClick={() => save.mutate({ id: row.id, memo: '' })}
        >
          <RotateCcw className="size-3" /> Back to the bank's text
        </button>
      )}
      {save.isError && (
        <span className="px-1 text-[11px] text-destructive">
          {(save.error as Error).message}
        </span>
      )}
    </div>
  );
}
