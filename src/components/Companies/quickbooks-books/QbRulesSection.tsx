import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { QbRule } from '@/api/quickbooksBooks';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { useQbRules } from '@/hooks/quickbooks-books/useQbRules';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { QbAddRuleDialog } from './QbAddRuleDialog';
import { QbNameDialog } from './QbNameDialog';
import { QbRuleRow } from './QbRuleRow';

/**
 * step9 (2026-12-24): the company's own QuickBooks rules, flat like QuickBooks' list of names —
 * "Ritas-Food" and "Ritas-Office Expense", the primary marked.
 */
export function QbRulesSection({ companyId, canEdit }: { companyId: number; canEdit: boolean }) {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim(), 300);
  const status = useQbStatus(companyId).data;
  const rules = useQbRules(companyId, q);
  const options = useQbOptions(companyId, canEdit);
  const [open, setOpen] = useState<{ what: 'edit' | 'rule'; row: QbRule } | null>(null);
  const rows = rules.data?.pages.flatMap((p) => p.rows) ?? [];
  const total = rules.data?.pages[0]?.total ?? 0;
  const editable = canEdit && !!options.data;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        The names in this company&rsquo;s QuickBooks and the bank descriptions that give them. A
        business with several categories has one name for each; new transactions get the primary one.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full max-w-sm">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, category, bank description…"
          />
        </div>
        <span className="text-xs text-muted-foreground">{total} names</span>
        {rules.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {status?.job && (
          <span className="ml-auto text-xs text-muted-foreground">
            {status.job.label}… {status.job.done} of {status.job.total}
          </span>
        )}
      </div>
      {options.isError && (
        <p className="text-sm text-destructive">
          QuickBooks could not be read, so nothing can be edited now:{' '}
          {(options.error as Error).message}
        </p>
      )}
      {rules.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : rules.isError ? (
        <p className="text-sm text-destructive">{(rules.error as Error).message}</p>
      ) : !rows.length ? (
        <p className="text-sm text-muted-foreground">{q ? 'Nothing matches.' : 'No names yet.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name in QuickBooks</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Bank descriptions</TableHead>
                {editable && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <QbRuleRow
                  key={r.key}
                  companyId={companyId}
                  row={r}
                  canEdit={editable}
                  onEdit={() => setOpen({ what: 'edit', row: r })}
                  onAddRule={() => setOpen({ what: 'rule', row: r })}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {rules.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          disabled={rules.isFetchingNextPage}
          onClick={() => void rules.fetchNextPage()}
        >
          Load more
        </Button>
      )}
      {open?.what === 'edit' && options.data && (
        <QbNameDialog
          companyId={companyId}
          row={open.row}
          options={options.data}
          depositsHeld={status?.depositsHeld ?? true}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.what === 'rule' && (
        <QbAddRuleDialog companyId={companyId} row={open.row} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
