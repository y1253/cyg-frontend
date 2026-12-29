import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Pencil, Split } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import type { QbTransaction } from '@/api/quickbooksBooks';
import { cn } from '@/lib/utils';
import { QbFileCount } from './QbFileCount';
import { QbNameTags } from './QbNameTags';
import { QbStatusCell } from './QbStatusCell';
import { QbTransactionDetails } from './QbTransactionDetails';

/** Which optional columns the list shows — only those QuickBooks uses. */
export interface QbColumns {
  className: boolean;
  locationName: boolean;
  customerName: boolean;
  taxCode: boolean;
}

const TYPE_NAMES: Record<string, string> = {
  Purchase: 'Expense',
  BillPayment: 'Bill payment',
  SalesReceipt: 'Sales receipt',
  RefundReceipt: 'Refund',
  JournalEntry: 'Journal entry',
  CreditCardPayment: 'Card payment',
};

const money = (n: number) =>
  new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const day = (iso: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—';

/** One transaction with the parts of its split under it. */
export function QbTransactionRow({
  companyId,
  row,
  columns,
  canEdit,
  onEdit,
  onSplit,
}: {
  companyId: number;
  row: QbTransaction;
  columns: QbColumns;
  canEdit: boolean;
  onEdit: () => void;
  onSplit: () => void;
}) {
  const optional = (['className', 'locationName', 'customerName', 'taxCode'] as const).filter(
    (c) => columns[c],
  );
  // Request #69: everything QuickBooks has on it, its attachments too.
  const [shown, setShown] = useState(false);
  const Chevron = shown ? ChevronDown : ChevronRight;
  return (
    <Fragment>
      <TableRow>
        <TableCell className="whitespace-nowrap">
          <button
            type="button"
            aria-expanded={shown}
            title="All its fields and attachments"
            className="flex items-start gap-1 text-left"
            onClick={() => setShown((v) => !v)}
          >
            <Chevron className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              {day(row.date)}
              <span className="block text-xs text-muted-foreground">
                {TYPE_NAMES[row.type ?? ''] ?? row.type ?? 'Bank'}
                {row.docNumber ? ` ${row.docNumber}` : ''}
              </span>
            </span>
          </button>
          <span className="block pl-4">
            <QbFileCount
              companyId={companyId}
              count={row.files}
              of={{ transactionId: row.id }}
              title={row.description}
              canEdit={canEdit}
            />
          </span>
        </TableCell>
        <TableCell className="max-w-52 whitespace-normal">
          {row.name ? (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {row.name} <QbNameTags type={row.nameType} active={row.nameActive} />
            </span>
          ) : (
            <span className="text-muted-foreground italic">No name</span>
          )}
        </TableCell>
        <TableCell className="max-w-72 whitespace-normal">
          {row.description}
          {row.bankDescription && (
            <div className="text-xs text-muted-foreground">Bank: {row.bankDescription}</div>
          )}
          {row.customFields?.map((f) => (
            <div key={f.id} className="text-xs text-muted-foreground">
              {f.name}: {f.value}
            </div>
          ))}
        </TableCell>
        <TableCell>
          <Badge variant="outline" className="font-normal">
            {row.parts.length ? `Split in ${row.parts.length}` : row.category}
          </Badge>
        </TableCell>
        {optional.map((c) => (
          <TableCell key={c} className="max-w-40 whitespace-normal">
            {row[c] ?? ''}
          </TableCell>
        ))}
        <TableCell className={cn('text-right tabular-nums', row.amount > 0 && 'text-[#2CA01C]')}>
          {money(row.amount)}
        </TableCell>
        <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
          {row.account}
        </TableCell>
        <TableCell>
          <QbStatusCell companyId={companyId} row={row} canEdit={canEdit} />
        </TableCell>
        {canEdit && (
          <TableCell className="px-1">
            {row.locked ? (
              <span title={row.locked} className="inline-flex p-2 text-muted-foreground">
                <Lock className="size-4" aria-label={row.locked} />
              </span>
            ) : (
              <div className="flex">
                <Button size="sm" variant="ghost" title="Edit" onClick={onEdit}>
                  <Pencil className="size-4" />
                </Button>
                <Button size="sm" variant="ghost" title="Split into categories" onClick={onSplit}>
                  <Split className="size-4" />
                </Button>
              </div>
            )}
          </TableCell>
        )}
      </TableRow>
      {shown && (
        <TableRow className="hover:bg-transparent">
          <TableCell
            colSpan={7 + optional.length + (canEdit ? 1 : 0)}
            className="max-w-0 whitespace-normal"
          >
            <QbTransactionDetails
              companyId={companyId}
              row={row}
              canEdit={canEdit}
              onEdit={onEdit}
              onSplit={onSplit}
            />
          </TableCell>
        </TableRow>
      )}
      {row.parts.map((p, i) => (
        <TableRow key={`${row.id}-${i}`} className="bg-muted/30 text-muted-foreground">
          <TableCell />
          <TableCell />
          <TableCell className="max-w-72 text-xs whitespace-normal">
            {p.description !== row.description ? p.description : ''}
          </TableCell>
          <TableCell>
            <Badge variant="outline" className="font-normal">
              {p.category}
            </Badge>
          </TableCell>
          {optional.map((c) => (
            <TableCell key={c} />
          ))}
          <TableCell className="text-right tabular-nums">{money(p.amount)}</TableCell>
          <TableCell className="hidden md:table-cell" />
          <TableCell />
          {canEdit && <TableCell />}
        </TableRow>
      ))}
    </Fragment>
  );
}
