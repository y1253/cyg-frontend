import { useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import type { QbNameFieldsEdit, QbOptions, QbRule } from '@/api/quickbooksBooks';
import { useEditQbName } from '@/hooks/quickbooks-books/useEditQbName';
import { QbCategorySelect } from './QbCategorySelect';
import { QbCellSelect } from './QbCellSelect';
import { QbMixConfirmDialog } from './QbMixConfirmDialog';
import { pickListOf } from './qb-rule-pick';

/**
 * Request #88: a value of a Rules row, changed by clicking it — without the pencil. On a "-mix"
 * it is asked first, because every line of its transactions gets it.
 */
export function QbRulePick({
  companyId,
  row,
  column,
  options,
  children,
}: {
  companyId: number;
  row: QbRule;
  /** 'category', or a `QbRuleColumn` key. */
  column: string;
  /** null = it cannot be changed here. */
  options: QbOptions | null;
  children: ReactNode;
}) {
  const edit = useEditQbName(companyId);
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState<{
    label: string;
    edit: { category?: string } & QbNameFieldsEdit;
  } | null>(null);
  const isCategory = column === 'category';
  const list = options && !isCategory ? pickListOf(column, options, row) : null;
  if (!options || (!isCategory && !list)) return children;
  const save = (label: string, change: { category?: string } & QbNameFieldsEdit) => {
    if (row.isMix) setAsking({ label, edit: change });
    else edit.mutate({ row, edit: change });
  };
  const close = () => setPicking(false);
  return (
    <>
      {!picking ? (
        <button
          type="button"
          title={`Click to change the ${isCategory ? 'category' : list!.label}`}
          disabled={edit.isPending}
          className="-mx-1 flex max-w-full items-center gap-1 rounded px-1 text-left hover:bg-muted hover:ring-1 hover:ring-border"
          onClick={() => {
            edit.reset();
            setPicking(true);
          }}
        >
          {children}
          {edit.isPending && <Loader2 className="size-3 shrink-0 animate-spin" />}
        </button>
      ) : (
        <div className="min-w-40">
          {isCategory ? (
            <QbCategorySelect
              companyId={companyId}
              categories={options.categories}
              value={row.category || null}
              onChange={(category) => category !== row.category && save(category, { category })}
              defaultOpen
              onClosed={close}
            />
          ) : (
            <QbCellSelect
              label={list!.label}
              options={list!.options}
              none={list!.none}
              free={list!.free}
              onPick={(v) => {
                const name = list!.options.find((o) => o.value === v)?.label ?? v;
                save(`${list!.label}: ${name ?? 'none'}`, list!.edit(v));
              }}
              onClosed={close}
            />
          )}
        </div>
      )}
      {edit.isError && <p className="text-xs text-destructive">{(edit.error as Error).message}</p>}
      {asking && (
        <QbMixConfirmDialog
          companyId={companyId}
          row={row}
          {...asking}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}
