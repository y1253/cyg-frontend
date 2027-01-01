import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type {
  QbDescription,
  QbNameFilter,
  QbRule,
  QbRuleSort,
  QbRuleView,
  QbSort,
} from '@/api/quickbooksBooks';
import { usePointerDrag } from '@/lib/pointer-drag';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { useQbRules } from '@/hooks/quickbooks-books/useQbRules';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { QbDescriptionDialog } from './QbDescriptionDialog';
import { QbMergeDialog } from './QbMergeDialog';
import { QbNameActiveDialog } from './QbNameActiveDialog';
import { QbAccountNotes } from './QbAccountNotes';
import { QbMergeResultNote } from './QbMergeResultNote';
import { QbNameFilters } from './QbNameFilters';
import { QbNameTransactionsDialog } from './QbNameTransactionsDialog';
import { QbNameDialog } from './QbNameDialog';
import { QbRuleColumnsMenu } from './QbRuleColumnsMenu';
import { QbRuleRow } from './QbRuleRow';
import { ruleColumns } from './qb-rule-columns';
import { QbSortButton, QbSortHead } from './QbSortHead';
import { qbMergeRefusal } from './qb-merge';

/**
 * step9 (2026-12-24): the company's own QuickBooks rules, flat like QuickBooks' list of names —
 * "Ritas-Food" and "Ritas-Office Expense", the primary marked. step12: every name of QuickBooks,
 * and one dragged onto another merges them there.
 */
export function QbRulesSection({ companyId, canEdit }: { companyId: number; canEdit: boolean }) {
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim(), 300);
  const status = useQbStatus(companyId).data;
  const [names, setNames] = useState<QbNameFilter & Pick<QbRuleView, 'used'>>({ active: 'yes' });
  const [sort, setSort] = useState<QbSort<QbRuleSort>>({ sort: 'name', dir: 'asc' });
  const rules = useQbRules(companyId, { ...(q ? { q } : {}), ...names, ...sort });
  const options = useQbOptions(companyId, canEdit);
  const [editing, setEditing] = useState<QbRule | null>(null);
  const [switching, setSwitching] = useState<QbRule | null>(null);
  const [showing, setShowing] = useState<QbRule | null>(null);
  /** `rule` null = a new description. */
  const [describing, setDescribing] = useState<{ row: QbRule; rule: QbDescription | null } | null>(
    null,
  );
  const [merging, setMerging] = useState<{ from: QbRule; into: QbRule } | null>(null);
  const rows = rules.data?.pages.flatMap((p) => p.rows) ?? [];
  const total = rules.data?.pages[0]?.total ?? 0;
  // Request #60: the class / tax code / custom field columns, hidden ones kept per viewer.
  const storeKey = `qb-rules-columns-${companyId}`;
  const [hidden, setHidden] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(storeKey) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const hide = (next: Set<string>) => {
    setHidden(next);
    localStorage.setItem(storeKey, JSON.stringify([...next]));
  };
  const customNames = rules.data?.pages[0]?.customFieldNames;
  const showCurrency = (rules.data?.pages[0]?.currencies?.length ?? 0) > 1;
  const allColumns = ruleColumns(rows, customNames ?? []);
  const fieldColumns = allColumns.filter((c) => !hidden.has(c.key));
  const editable = canEdit && !!options.data;
  const byKey = (key: string) => rows.find((r) => r.key === key);
  const { drag, start, refusal, ghost } = usePointerDrag<QbRule>({
    refuse: (from, key) => {
      const into = byKey(key);
      return into ? qbMergeRefusal(from, into) : 'Drop it on a name of this list';
    },
    onDrop: (from, key) => setMerging({ from, into: byKey(key)! }),
  });
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Every name in this company&rsquo;s QuickBooks, and the bank descriptions that give it: a
        transaction with that description always gets that name. The primary only decides for a
        description that several names of one business share.
        {editable &&
          ' Drag a name onto another by its handle to merge them in QuickBooks. Click a category or a field to change it.'}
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
        <QbRuleColumnsMenu columns={allColumns} hidden={hidden} onChange={hide} />
        {rules.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {status?.checking && !status.job && (
          <span className="ml-auto text-xs text-muted-foreground">Checking QuickBooks…</span>
        )}
        {status?.job && (
          <span className="ml-auto text-xs text-muted-foreground">
            {status.job.label}… {status.job.done} of {status.job.total}
          </span>
        )}
      </div>
      <QbNameFilters usage value={names} onChange={setNames} />
      <QbMergeResultNote result={status?.merge ?? null} />
      <QbAccountNotes notes={status?.accountNotes} />
      {ghost}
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
        <p className="text-sm text-muted-foreground">{q || names.type || names.active ? 'Nothing matches.' : 'No names yet.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {editable && <TableHead className="w-8" />}
                <TableHead>
                  <div className="flex gap-4">
                    <QbSortButton
                      by="name"
                      label="Name in QuickBooks"
                      value={sort}
                      onChange={setSort}
                    />
                    <QbSortButton
                      by="count"
                      label="Transactions"
                      first="desc"
                      value={sort}
                      onChange={setSort}
                    />
                    <QbSortButton by="total" label="Total" value={sort} onChange={setSort} />
                  </div>
                </TableHead>
                <QbSortHead by="category" label="Category" value={sort} onChange={setSort} />
                {fieldColumns.map((c) => (
                  <TableHead key={c.key} className="whitespace-nowrap">
                    {c.label}
                  </TableHead>
                ))}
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
                  fieldColumns={fieldColumns}
                showCurrency={showCurrency}
                  canEdit={editable}
                  options={options.data ?? null}
                  over={drag?.over === r.key ? (refusal ? 'refused' : 'drop') : null}
                  onDragStart={start(r, r.name)}
                  onEdit={() => setEditing(r)}
                  onActive={() => setSwitching(r)}
                  onTransactions={() => setShowing(r)}
                  onDescription={(rule) => setDescribing({ row: r, rule })}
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
      {editing && options.data && (
        <QbNameDialog
          companyId={companyId}
          row={editing}
          options={options.data}
          depositsHeld={status?.depositsHeld ?? true}
          onClose={() => setEditing(null)}
        />
      )}
      {switching && (
        <QbNameActiveDialog
          companyId={companyId}
          row={switching}
          onClose={() => setSwitching(null)}
        />
      )}
      {showing && (
        <QbNameTransactionsDialog
          companyId={companyId}
          row={showing}
          options={editable ? (options.data ?? null) : null}
          onClose={() => setShowing(null)}
        />
      )}
      {describing && (
        <QbDescriptionDialog
          companyId={companyId}
          row={describing.row}
          rule={describing.rule}
          names={options.data?.names ?? []}
          options={editable ? (options.data ?? null) : null}
          primaryName={rows.find((r) => r.nameId === describing.row.nameId && r.primary)?.name}
          onClose={() => setDescribing(null)}
        />
      )}
      {merging && (
        <QbMergeDialog companyId={companyId} {...merging} onClose={() => setMerging(null)} />
      )}
    </div>
  );
}
