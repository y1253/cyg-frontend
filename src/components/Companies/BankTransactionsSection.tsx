import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { BankTransactionRow } from '@/api/bankTransactions';
import { BankCustomCell } from './BankCustomCell';
import { BankDescriptionCell } from './BankDescriptionCell';
import { QBO_KIND_LABELS } from '@/lib/custom-columns';
import { useBankColumns } from '@/hooks/bank/useBankColumns';
import { useBankCategories } from '@/hooks/bank/useBankCategories';
import { useBankTransactions } from '@/hooks/bank/useBankTransactions';
import { cn } from '@/lib/utils';
import { QboPullButton } from './QboPullButton';
import { BankTransactionEditDialog } from './bank/BankTransactionEditDialog';

const money = (n: number) =>
  new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const fmtDay = (iso: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—';

function QboCell({ row }: { row: BankTransactionRow }) {
  if (!row.qbo) return null;
  if (row.qbo.error)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-destructive" title={row.qbo.error}>
        <AlertTriangle className="size-3.5" /> Failed
      </span>
    );
  if (row.qbo.id)
    return (
      <span
        className="inline-flex items-center gap-1 text-xs text-[#2CA01C]"
        title={row.qbo.syncedAt ? `Sent ${new Date(row.qbo.syncedAt).toLocaleString()}` : undefined}
      >
        <CheckCircle2 className="size-3.5" /> Sent
      </span>
    );
  return <span className="text-xs text-muted-foreground">—</span>;
}

/**
 * step11 (2026-11-23): the company's bank transactions as the customer API categorised them
 * (name, category, account). Management changes a name / category — through the customer
 * API, which then updates QuickBooks. Splits are shown under their transaction, read-only.
 * step11 part 6 (2026-11-29): with the description, editable in place (QuickBooks' memo).
 */
export function BankTransactionsSection({
  companyId,
  canEdit,
}: {
  companyId: number;
  canEdit: boolean;
}) {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(search), 300);
    return () => clearTimeout(t);
  }, [search]);
  const txns = useBankTransactions(companyId, q);
  const categories = useBankCategories(companyId);
  const columns = useBankColumns(companyId).data ?? [];
  const [editing, setEditing] = useState<BankTransactionRow | null>(null);
  const rows = txns.data?.pages.flatMap((p) => p.rows) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, description, category…"
          />
        </div>
        {txns.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        <div className="ml-auto">
          <QboPullButton companyId={companyId} />
        </div>
      </div>

      {txns.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : txns.isError ? (
        <p className="text-sm text-destructive">{(txns.error as Error).message}</p>
      ) : !rows.length ? (
        <p className="text-sm text-muted-foreground">
          {q ? 'Nothing matches.' : 'No bank transactions yet — connect a bank in the Details tab.'}
        </p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                {columns.map((c) => (
                  <TableHead
                    key={c.id}
                    className="min-w-32"
                    title={c.qbo ? `Linked to the ${QBO_KIND_LABELS[c.qbo]}` : undefined}
                  >
                    {c.name}
                    {c.qbo && (
                      <span className="ml-1 rounded bg-[#2CA01C]/10 px-1 text-[10px] font-medium text-[#2CA01C]">
                        QB
                      </span>
                    )}
                  </TableHead>
                ))}
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Account</TableHead>
                <TableHead>QuickBooks</TableHead>
                {canEdit && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const split = r.kind === 'split';
                return (
                  <TableRow key={r.key} className={cn(split && 'bg-muted/30 text-muted-foreground')}>
                    <TableCell className="whitespace-nowrap">{split ? '' : fmtDay(r.date)}</TableCell>
                    <TableCell className={cn('whitespace-normal', split && 'pl-8')}>
                      {r.subName ?? r.name ?? (
                        <span className="text-muted-foreground italic">Unclarified name</span>
                      )}
                      {split && <span className="ml-1 text-xs">(split)</span>}
                    </TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      {!split && (
                        <BankDescriptionCell companyId={companyId} row={r} canEdit={canEdit} />
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal">
                        {r.category}
                      </Badge>
                    </TableCell>
                    {columns.map((c) => (
                      <TableCell key={c.id} className="max-w-48">
                        <BankCustomCell
                          companyId={companyId}
                          column={c}
                          rowId={r.id}
                          cell={r.custom?.[c.id]}
                          canEdit={canEdit}
                        />
                      </TableCell>
                    ))}
                    <TableCell
                      className={cn(
                        'text-right tabular-nums',
                        !split && r.amount > 0 && 'text-[#2CA01C]',
                      )}
                    >
                      {money(r.amount)}
                      {r.fullAmount !== null && r.fullAmount !== r.amount && (
                        <div className="text-xs text-muted-foreground">of {money(r.fullAmount)}</div>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                      {split ? '' : r.account}
                    </TableCell>
                    <TableCell>
                      <QboCell row={r} />
                    </TableCell>
                    {canEdit && (
                      <TableCell className="px-1">
                        {!split && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Edit name / category"
                            disabled={!categories.data}
                            onClick={() => setEditing(r)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {txns.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          disabled={txns.isFetchingNextPage}
          onClick={() => void txns.fetchNextPage()}
        >
          {txns.isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
          Load more
        </Button>
      )}

      {editing && categories.data && (
        <BankTransactionEditDialog
          companyId={companyId}
          row={editing}
          categories={categories.data}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
