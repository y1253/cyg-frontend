import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { QbTransaction } from '@/api/quickbooksBooks';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { useQbTransactions } from '@/hooks/quickbooks-books/useQbTransactions';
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
  const q = useDebounced(search.trim(), 300);
  const status = useQbStatus(companyId).data;
  const txns = useQbTransactions(companyId, q, failedOnly ? 'failed' : null);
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
        {txns.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {canEdit && (
          <div className="ml-auto">
            <QbSyncButton companyId={companyId} status={status} />
          </div>
        )}
      </div>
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
          {q || failedOnly ? 'Nothing matches.' : 'QuickBooks has no transactions since that date.'}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                {columns.className && <TableHead>Class</TableHead>}
                {columns.locationName && <TableHead>Location</TableHead>}
                {columns.customerName && <TableHead>Customer</TableHead>}
                {columns.taxCode && <TableHead>Tax code</TableHead>}
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="hidden md:table-cell">Account</TableHead>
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
