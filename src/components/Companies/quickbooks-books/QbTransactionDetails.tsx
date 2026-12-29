import type { ReactNode } from 'react';
import { ExternalLink, Lock, Pencil, Split } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QbTransaction } from '@/api/quickbooksBooks';
import { QbNameTags } from './QbNameTags';
import { qboUrl } from './qbo-url';

const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TYPE_NAMES: Record<string, string> = {
  Purchase: 'Expense',
  BillPayment: 'Bill payment',
  SalesReceipt: 'Sales receipt',
  RefundReceipt: 'Refund',
  JournalEntry: 'Journal entry',
  CreditCardPayment: 'Card payment',
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

/**
 * Request #62 (2026-12-28): everything QuickBooks has on one transaction, read here — staff at a
 * computer not signed in to QuickBooks see and change it without opening QuickBooks.
 */
export function QbTransactionDetails({
  row,
  canEdit,
  onEdit,
  onSplit,
}: {
  row: QbTransaction;
  /** Management, with QuickBooks readable. */
  canEdit: boolean;
  onEdit: () => void;
  onSplit: () => void;
}) {
  const url = qboUrl(row.type, row.qbo.id);
  return (
    <div className="flex flex-col gap-3 rounded-md bg-muted/40 p-3">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        <Field label="Type">
          {TYPE_NAMES[row.type ?? ''] ?? row.type ?? 'Bank'}
          {row.docNumber ? ` #${row.docNumber}` : ''}
        </Field>
        <Field label="Name">
          {row.name && (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {row.name} <QbNameTags type={row.nameType} active={row.nameActive} />
            </span>
          )}
        </Field>
        <Field label="Bank account">{row.account}</Field>
        <Field label="Category">
          {row.parts.length ? `Split in ${row.parts.length}` : row.category}
        </Field>
        <Field label="Class">{row.className}</Field>
        <Field label="Sales tax code">{row.taxCode}</Field>
        <Field label="Location">{row.locationName}</Field>
        {row.type === 'Purchase' && <Field label="Customer">{row.customerName}</Field>}
        {row.customFields?.map((f) => (
          <Field key={f.id} label={f.name}>
            {f.value}
          </Field>
        ))}
      </dl>
      <dl className="grid grid-cols-1 gap-2">
        <Field label="Description">{row.description}</Field>
        {row.bankDescription && <Field label="Bank's description">{row.bankDescription}</Field>}
      </dl>
      {row.parts.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Split</span>
          {row.parts.map((p, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline" className="font-normal">
                {p.category}
              </Badge>
              {p.className && <span className="text-xs text-muted-foreground">{p.className}</span>}
              {p.taxCode && <span className="text-xs text-muted-foreground">{p.taxCode}</span>}
              <span className="ml-auto tabular-nums">{money(p.amount)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {canEdit &&
          (row.locked ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Lock className="size-3" /> {row.locked}
            </span>
          ) : (
            <>
              <Button size="sm" onClick={onEdit}>
                <Pencil className="size-4" /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={onSplit}>
                <Split className="size-4" /> Split
              </Button>
            </>
          ))}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-xs text-[#2CA01C] hover:underline"
          >
            Open in QuickBooks <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}
