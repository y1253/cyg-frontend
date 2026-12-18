import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { BankCell, BankColumn } from '@/api/bankTransactions';
import { useSaveBankAnswer } from '@/hooks/useBankTransactions';
import { useAddColumnOption } from '@/hooks/useRulesCatalog';
import { answerProblem, canAddOption, typedValue } from '@/lib/custom-columns';
import { cn } from '@/lib/utils';

const NONE = '__none__';
const ADD = '__add__';


/** What a cell save sends: the typed value, or the picked option (with its label). */
export interface ColumnCellSave {
  value: string | null;
  dropDownId: number | null;
  label: string | null;
}

/**
 * One cell of a customer's own column (a QuickBooks class, location, customer or custom
 * field, or a column they made): a DROPDOWN picks an option, the others type (the column's
 * rules enforced while typing, `answerProblem` before sending). Used for a transaction's
 * answer (Bank transactions tab) and a name's default (Rules tab). Read-only without `canEdit`.
 */
export function ColumnCell({
  column,
  cell,
  canEdit,
  onSave,
  serverError,
  onStartEdit,
  placeholder = '—',
  onAddOption,
}: {
  column: BankColumn;
  cell: BankCell | undefined;
  canEdit: boolean;
  onSave: (v: ColumnCellSave) => void;
  serverError: string | null;
  onStartEdit?: () => void;
  placeholder?: string;
  /** step8: "New class… / New option…" — made, then picked for this cell. */
  onAddOption?: (label: string) => Promise<{ id: number; label: string }>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [addBusy, setAddBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const error = problem ?? serverError;
  const stored = cell?.value ?? '';

  if (!canEdit) {
    return (
      <span className={cn('block truncate text-sm', !stored && 'text-muted-foreground/60')}>
        {stored || placeholder}
      </span>
    );
  }

  if (column.type === 'DROPDOWN') {
    const value =
      cell?.dropDownId != null && column.options.some((o) => o.id === cell.dropDownId)
        ? String(cell.dropDownId)
        : null;
    const addLabel = column.qbo === 'CLASS' ? 'New class…' : 'New option…';
    const items = {
      [NONE]: '—',
      ...Object.fromEntries(column.options.map((o) => [String(o.id), o.label])),
      ...(onAddOption ? { [ADD]: addLabel } : {}),
    };
    if (adding !== null) {
      const add = async () => {
        const label = adding.trim();
        if (!label || !onAddOption) return;
        setAddBusy(true);
        setAddError(null);
        try {
          const made = await onAddOption(label);
          setAdding(null);
          onSave({ value: null, dropDownId: made.id, label: made.label });
        } catch (err) {
          setAddError(err instanceof Error ? err.message : 'Could not add it');
        } finally {
          setAddBusy(false);
        }
      };
      return (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 gap-1">
            <Input
              autoFocus
              value={adding}
              placeholder={column.qbo === 'CLASS' ? 'Class name' : 'Option'}
              className="h-7 min-w-0 flex-1 text-xs"
              onChange={(e) => setAdding(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void add();
                }
                if (e.key === 'Escape') setAdding(null);
              }}
            />
            <Button
              size="sm"
              className="h-7"
              disabled={addBusy || !adding.trim()}
              onClick={() => void add()}
            >
              Add
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7"
              onClick={() => setAdding(null)}
            >
              Cancel
            </Button>
          </span>
          {column.qbo === 'CLASS' && (
            <span className="text-[11px] text-muted-foreground">
              Made in QuickBooks too while sending to QuickBooks is on.
            </span>
          )}
          {addError && <span className="text-[11px] text-destructive">{addError}</span>}
        </span>
      );
    }
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <Select
          items={items}
          value={value}
          onValueChange={(v) => {
            if (v === ADD) {
              setAdding('');
              setAddError(null);
              return;
            }
            const id = !v || v === NONE ? null : Number(v);
            onSave({
              value: null,
              dropDownId: id,
              label: column.options.find((o) => o.id === id)?.label ?? null,
            });
          }}
        >
          <SelectTrigger
            size="sm"
            className={cn('h-7 w-full min-w-0 text-xs', !value && 'text-muted-foreground')}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value={NONE}>—</SelectItem>
            {[...column.options]
              .sort((a, b) => a.label.localeCompare(b.label))
              .map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.label}
                </SelectItem>
              ))}
            {onAddOption && <SelectItem value={ADD}>{addLabel}</SelectItem>}
          </SelectContent>
        </Select>
        {error && <span className="text-[11px] text-destructive">{error}</span>}
      </span>
    );
  }

  // step8 (2026-12-18): a DATE column is a date picker.
  if (column.type === 'DATE') {
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <Input
          type="date"
          value={answerProblem(column, stored) ? '' : stored}
          onChange={(e) => {
            const v = e.target.value;
            if (v !== stored && !answerProblem(column, v))
              onSave({ value: v || null, dropDownId: null, label: null });
          }}
          className="h-7 w-full min-w-0 px-1 text-xs"
        />
        {error && <span className="text-[11px] text-destructive">{error}</span>}
      </span>
    );
  }

  const commit = () => {
    if (draft === null) return;
    const why = answerProblem(column, draft);
    if (why) {
      setProblem(why);
      return;
    }
    setProblem(null);
    const next = draft.trim();
    setDraft(null);
    if (next === stored) return;
    onSave({ value: next || null, dropDownId: null, label: null });
  };

  if (draft === null) {
    return (
      <span className="flex min-w-0 flex-col gap-0.5">
        <button
          type="button"
          onClick={() => {
            setDraft(stored);
            setProblem(null);
            onStartEdit?.();
          }}
          title="Click to edit"
          className={cn(
            'block w-full min-w-0 truncate rounded px-1 py-0.5 text-left text-sm hover:bg-black/5',
            !stored && 'text-muted-foreground/60',
          )}
        >
          {stored || placeholder}
        </button>
        {error && <span className="text-[11px] text-destructive">{error}</span>}
      </span>
    );
  }

  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <Input
        autoFocus
        value={draft}
        className="h-7 text-sm"
        inputMode={column.type === 'NUMBER' ? 'decimal' : undefined}
        onChange={(e) => {
          setDraft(typedValue(column, e.target.value));
          setProblem(null);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(null);
            setProblem(null);
          }
        }}
      />
      {error && <span className="text-[11px] text-destructive">{error}</span>}
    </span>
  );
}

/** step11 part 4: a transaction's (or split's) answer on the Bank transactions tab. */
export function BankCustomCell({
  companyId,
  column,
  rowId,
  cell,
  canEdit,
}: {
  companyId: number;
  column: BankColumn;
  rowId: number;
  cell: BankCell | undefined;
  canEdit: boolean;
}) {
  const save = useSaveBankAnswer(companyId);
  const addOption = useAddColumnOption(companyId);
  return (
    <ColumnCell
      column={column}
      cell={cell}
      canEdit={canEdit}
      serverError={save.error instanceof Error ? save.error.message : null}
      onStartEdit={() => save.reset()}
      onSave={(v) => save.mutate({ id: rowId, columnId: column.id, ...v })}
      onAddOption={
        canAddOption(column)
          ? (label) => addOption.mutateAsync({ columnId: column.id, label })
          : undefined
      }
    />
  );
}
