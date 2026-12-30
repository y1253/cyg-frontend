import type { ReactNode } from 'react';
import { ExternalLink, FileText, Loader2, Lock, Pencil, Split } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QbTransaction } from '@/api/quickbooksBooks';
import { useOpenQbStatement } from '@/hooks/quickbooks-books/useOpenQbStatement';
import { useQbLive } from '@/hooks/quickbooks-books/useQbLive';
import { QbAttachments } from './QbAttachments';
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

const PAYMENT: Record<string, string> = {
  CreditCard: 'Credit card',
  Cash: 'Bank account',
  Check: 'Cheque',
};

const monthText = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

const moment = (iso: string) => new Date(iso).toLocaleString();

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
 * computer not signed in to QuickBooks see and change it without opening QuickBooks. Request #69:
 * its attachments too, and the fields our copy does not keep (read from QuickBooks when opened).
 */
export function QbTransactionDetails({
  companyId,
  row,
  canEdit,
  onEdit,
  onSplit,
}: {
  companyId: number;
  row: QbTransaction;
  /** Management, with QuickBooks readable. */
  canEdit: boolean;
  onEdit: () => void;
  onSplit: () => void;
}) {
  const url = qboUrl(row.type, row.qbo.id);
  const statement = useOpenQbStatement(companyId);
  const live = useQbLive(companyId, row.id);
  const more = live.data?.details;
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
        {more?.paymentType && (
          <Field label="Payment method">{PAYMENT[more.paymentType] ?? more.paymentType}</Field>
        )}
        {more?.total != null && (
          <Field label="Total">
            {money(more.total)} {more.currency}
            {more.exchangeRate && more.exchangeRate !== 1 ? ` · rate ${more.exchangeRate}` : ''}
          </Field>
        )}
        {!!more?.tax && <Field label="Sales tax">{money(more.tax)}</Field>}
        {more?.createdAt && <Field label="Created">{moment(more.createdAt)}</Field>}
        {more?.updatedAt && <Field label="Last changed">{moment(more.updatedAt)}</Field>}
      </dl>
      <dl className="grid grid-cols-1 gap-2">
        <Field label="Description">{row.description}</Field>
        {more?.memo && more.memo !== row.description && <Field label="Memo">{more.memo}</Field>}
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
      {live.data ? (
        <QbAttachments
          companyId={companyId}
          transactionId={row.id}
          live={live.data}
          canEdit={canEdit && !!row.qbo.id}
        />
      ) : live.isError ? (
        <p className="text-xs text-destructive">{(live.error as Error).message}</p>
      ) : (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Reading the attachments…
        </span>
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
        {statement.isError && (
          <span className="text-xs text-destructive">{(statement.error as Error).message}</span>
        )}
        <span className="ml-auto" />
        {row.qbo.id && row.date && row.account && (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-[#2CA01C] hover:underline disabled:opacity-60"
            title="This bank account's month as a PDF, made from QuickBooks"
            disabled={statement.isPending}
            onClick={() => statement.mutate(row.id)}
          >
            Bank statement ({monthText(row.date)}){' '}
            {statement.isPending ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <FileText className="size-3" />
            )}
          </button>
        )}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#2CA01C] hover:underline"
          >
            Open in QuickBooks <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}
