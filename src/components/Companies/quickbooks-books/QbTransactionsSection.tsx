import { useState } from 'react';
import { AlertTriangle, Loader2, Plus, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type {
  QbNameFilter,
  QbSort,
  QbTransaction,
  QbTransactionSort,
} from '@/api/quickbooksBooks';
import { NewCategoryDialog } from '@/components/Companies/NewCategoryDialog';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useCreateQbCategory } from '@/hooks/quickbooks-books/useCreateQbCategory';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { useQbTransactions } from '@/hooks/quickbooks-books/useQbTransactions';
import { useRetryFailedQb } from '@/hooks/quickbooks-books/useRetryFailedQb';
import { QbAccountNotes } from './QbAccountNotes';
import { QbNameFilters } from './QbNameFilters';
import { QbSortHead } from './QbSortHead';
import { QbSplitDialog } from './QbSplitDialog';
import { QbSyncButton } from './QbSyncButton';
import { QbTransactionDialog } from './QbTransactionDialog';
import { QbTransactionRow, type QbColumns } from './QbTransactionRow';

/**
 * step9 (2026-12-24): the company's transactions as QuickBooks has them. Management edits them;
 * QuickBooks is written first, so what is shown is what QuickBooks answered.
 */
export function QbTransactionsSection({
  companyId,
  canEdit,
}: {
  companyId: number;
  canEdit: boolean;
}) {
  const [search, setSearch] = useState('');
  const [failedOnly, setFailedOnly] = useState(false);
  const [names, setNames] = useState<QbNameFilter>({});
  const [sort, setSort] = useState<QbSort<QbTransactionSort>>({ sort: 'date', dir: 'desc' });
  const [adding, setAdding] = useState(false);
  const q = useDebounced(search.trim(), 300);
  const status = useQbStatus(companyId).data;
  const txns = useQbTransactions(companyId, {
    ...(q ? { q } : {}),
    ...(failedOnly ? { filter: 'failed' as const } : {}),
    ...names,
    ...sort,
  });
  const retryAll = useRetryFailedQb(companyId);
  const createCategory = useCreateQbCategory(companyId);
  const options = useQbOptions(companyId, canEdit);
  const [open, setOpen] = useState<{ what: 'edit' | 'split'; row: QbTransaction } | null>(null);
  const rows = txns.data?.pages.flatMap((p) => p.rows) ?? [];
  const uses = (c: keyof QbColumns) => rows.some((r) => r[c]);
  const columns: QbColumns = {
    className: uses('className'),
    locationName: uses('locationName'),
    customerName: uses('customerName'),
    taxCode: uses('taxCode'),
  };
  const editable = canEdit && !!options.data;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, description, category, amount…"
          />
        </div>
        {(failedOnly || !!status?.failed) && (
          <Button
            size="sm"
            variant={failedOnly ? 'default' : 'outline'}
            onClick={() => setFailedOnly((v) => !v)}
          >
            <AlertTriangle className="size-4" /> {status?.failed ?? 0} need attention
          </Button>
        )}
        {editable && !!status?.failed && (
          <Button
            size="sm"
            variant="outline"
            disabled={retryAll.isPending || !!status.run?.running || !!status.job}
            title="Every transaction that could not be moved in QuickBooks is tried again"
            onClick={() => retryAll.mutate(undefined)}
          >
            <RotateCw className={retryAll.isPending ? 'size-4 animate-spin' : 'size-4'} /> Try all
            again
          </Button>
        )}
        {txns.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {!canEdit && status?.checking && (
          <span className="text-xs text-muted-foreground">Checking QuickBooks…</span>
        )}
        {canEdit && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!editable}
              onClick={() => setAdding(true)}
            >
              <Plus className="size-4" /> New category
            </Button>
            <QbSyncButton companyId={companyId} status={status} />
          </div>
        )}
      </div>
      {retryAll.isError && (
        <p className="text-sm text-destructive">{(retryAll.error as Error).message}</p>
      )}
      <QbAccountNotes notes={status?.accountNotes} />
      <QbNameFilters noName value={names} onChange={setNames} />
      {options.isError && (
        <p className="text-sm text-destructive">
          QuickBooks could not be read, so nothing can be edited now:{' '}
          {(options.error as Error).message}
        </p>
      )}
      {txns.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : txns.isError ? (
        <p className="text-sm text-destructive">{(txns.error as Error).message}</p>
      ) : !rows.length ? (
        <p className="text-sm text-muted-foreground">
          {q || failedOnly || names.type || names.active ? 'Nothing matches.' : 'QuickBooks has no transactions since that date.'}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <QbSortHead by="date" label="Date" first="desc" value={sort} onChange={setSort} />
                <QbSortHead by="name" label="Name" value={sort} onChange={setSort} />
                <TableHead>Description</TableHead>
                <QbSortHead by="category" label="Category" value={sort} onChange={setSort} />
                {columns.className && <TableHead>Class</TableHead>}
                {columns.locationName && <TableHead>Location</TableHead>}
                {columns.customerName && <TableHead>Customer</TableHead>}
                {columns.taxCode && <TableHead>Tax code</TableHead>}
                <QbSortHead
                  by="amount"
                  label="Amount"
                  className="text-right"
                  value={sort}
                  onChange={setSort}
                />
                <QbSortHead
                  by="account"
                  label="Account"
                  className="hidden md:table-cell"
                  value={sort}
                  onChange={setSort}
                />
                <TableHead>QuickBooks</TableHead>
                {editable && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <QbTransactionRow
                  key={r.id}
                  companyId={companyId}
                  row={r}
                  columns={columns}
                  canEdit={editable}
                  onEdit={() => setOpen({ what: 'edit', row: r })}
                  onSplit={() => setOpen({ what: 'split', row: r })}
                />
              ))}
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
          {txns.isFetchingNextPage && <Loader2 className="size-4 animate-spin" />} Load more
        </Button>
      )}
      <NewCategoryDialog
        create={createCategory}
        open={adding}
        onOpenChange={setAdding}
        onCreated={() => undefined}
      />
      {open?.what === 'edit' && options.data && (
        <QbTransactionDialog
          companyId={companyId}
          row={open.row}
          options={options.data}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.what === 'split' && options.data && (
        <QbSplitDialog
          companyId={companyId}
          row={open.row}
          options={options.data}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
