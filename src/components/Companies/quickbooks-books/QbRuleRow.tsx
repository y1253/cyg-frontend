import { useState, type PointerEvent } from 'react';
import { GripVertical, Pencil, Plus, Power, PowerOff, Star, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import type { QbDescription, QbOptions, QbRule } from '@/api/quickbooksBooks';
import { useRemoveQbRule } from '@/hooks/quickbooks-books/useRemoveQbRule';
import { useSetQbPrimary } from '@/hooks/quickbooks-books/useSetQbPrimary';
import { cn } from '@/lib/utils';
import { QbFileCount } from './QbFileCount';
import { QbNameTags } from './QbNameTags';
import { QbRulePick } from './QbRulePick';
import { fieldText, mixText, shownFields, type QbRuleColumn } from './qb-rule-columns';

const SHOWN = 4;

const money = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** One QuickBooks name with its category and the bank descriptions that give it. */
export function QbRuleRow({
  companyId,
  row,
  fieldColumns,
  showCurrency,
  canEdit,
  options,
  over,
  onDragStart,
  onEdit,
  onActive,
  onDescription,
  onTransactions,
}: {
  companyId: number;
  row: QbRule;
  /** Request #60: class, tax code, custom fields … as its transactions carry them. */
  fieldColumns: QbRuleColumn[];
  /** Request #92: the company's names are in more than one currency. */
  showCurrency: boolean;
  canEdit: boolean;
  /** Request #88: what a click on a value lets staff pick from. */
  options: QbOptions | null;
  /** Another name is held above it. */
  over: 'drop' | 'refused' | null;
  onDragStart: (e: PointerEvent) => void;
  onEdit: () => void;
  /** Request #64: asks to make it inactive, or active again. */
  onActive: () => void;
  /** null = add one. */
  onDescription: (rule: QbDescription | null) => void;
  /** Shows what the number counts. */
  onTransactions: () => void;
}) {
  const primary = useSetQbPrimary(companyId);
  const remove = useRemoveQbRule(companyId);
  const [all, setAll] = useState(false);
  const error = primary.error ?? remove.error;
  // An inactive name is made active first.
  const editable = canEdit && row.active;
  const picks = editable ? options : null;
  const mixCategory = row.isMix ? mixText(row.categories) : null;
  return (
    <TableRow
      data-drop-key={canEdit ? row.key : undefined}
      className={cn(
        over === 'drop' && 'bg-teal-50 ring-1 ring-teal-400 ring-inset hover:bg-teal-50',
        over === 'refused' && 'bg-muted',
      )}
    >
      {canEdit && (
        <TableCell className="w-8 pr-0">
          <span
            title="Drag onto another name to merge"
            className="block cursor-grab touch-none text-muted-foreground select-none hover:text-foreground"
            onPointerDown={onDragStart}
          >
            <GripVertical className="size-4" />
          </span>
        </TableCell>
      )}
      <TableCell className="whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{row.name}</span>
          <QbNameTags
            type={row.type}
            active={row.active}
            currency={showCurrency ? row.currency : null}
          />
          {row.primary && (
            <Badge
              className="bg-[#2CA01C] text-white hover:bg-[#2CA01C]"
              title="Gets the descriptions that several names of this business share"
            >
              Primary
            </Badge>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          {row.count || row.waiting ? (
            <button
              type="button"
              className="underline decoration-dotted underline-offset-2 hover:text-foreground"
              title="Show them"
              onClick={onTransactions}
            >
              {row.count} transaction{row.count === 1 ? '' : 's'}
              {row.waiting > 0 && `, ${row.waiting} not in QuickBooks yet`}
            </button>
          ) : (
            'No transactions'
          )}
          {row.count > 0 && (
            <span
              className="tabular-nums"
              title="What its transactions in QuickBooks add up to; minus = money out"
            >
              {' · '}
              {money(row.total)}
            </span>
          )}
          {row.last ? `, last ${new Date(`${row.last}T00:00:00`).toLocaleDateString()}` : ''}
          <QbFileCount
            companyId={companyId}
            count={row.files}
            of={{ nameId: row.nameId, subNameId: row.subNameId }}
            title={row.name}
            canEdit={canEdit}
          />
          {row.leftover && ' · the old name: it has one for each category now'}
        </div>
      </TableCell>
      <TableCell>
        <QbRulePick companyId={companyId} row={row} column="category" options={picks}>
          {mixCategory?.title ? (
            <span className="text-xs text-muted-foreground" title={mixCategory.title}>
              {mixCategory.main}
            </span>
          ) : mixCategory || row.category ? (
            <Badge variant="outline" className="font-normal">
              {mixCategory?.main ?? row.category}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </QbRulePick>
      </TableCell>
      {fieldColumns.map((c) => {
        const value = row.fields ? c.pick(shownFields(row)) : null;
        const mix = row.isMix ? mixText(value) : null;
        const t = row.isMix ? mix && { main: mix.main, more: null } : fieldText(value);
        return (
          <TableCell key={c.key} className="max-w-40 whitespace-normal">
            <QbRulePick companyId={companyId} row={row} column={c.key} options={picks}>
            {t ? (
              <span
                title={
                  t.more
                    ? row.setFields && !row.isMix
                      ? `This name's own: ${t.main === '—' ? 'none' : t.main}; ${t.more.slice(1)} have something else`
                      : `Most of its transactions: ${t.main}; ${t.more.slice(1)} have something else`
                    : mix?.title
                }
              >
                <span className={cn('text-sm', mix?.title && 'text-xs text-muted-foreground')}>{t.main}</span>
                {t.more && <span className="block text-xs text-muted-foreground">{t.more}</span>}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">—</span>
            )}
            </QbRulePick>
          </TableCell>
        );
      })}
      <TableCell className="max-w-96 whitespace-normal">
        <div className="flex flex-wrap items-center gap-1">
          {row.rules.slice(0, all ? undefined : SHOWN).map((r) => {
            const text = r.kind === 'CONTAINS' ? `contains “${r.text}”` : r.text;
            return (
              <Badge key={r.id} variant="secondary" className="max-w-full gap-1 font-normal">
                {r.shared && (
                  <span title="Shared by the names of this business — the primary one gets it">
                    <Users className="size-3 text-[#2CA01C]" aria-label="Shared, goes to the primary" />
                  </span>
                )}
                {canEdit ? (
                  <button
                    type="button"
                    className="truncate hover:underline"
                    title={`${r.text} — click to change it or give it to another name`}
                    onClick={() => onDescription(r)}
                  >
                    {text}
                  </button>
                ) : (
                  <span className="truncate" title={r.text}>
                    {text}
                  </span>
                )}
                {canEdit && (
                  <button
                    type="button"
                    aria-label={`Remove ${r.text}`}
                    title={`${r.shared ? 'Remove it from every name of this business' : 'Remove it'}. It will not come back by itself; QuickBooks is not changed.`}
                    className="shrink-0"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(r.id)}
                  >
                    <X className="size-3" />
                  </button>
                )}
              </Badge>
            );
          })}
          {row.rules.length > SHOWN && (
            <button
              type="button"
              className="text-xs text-muted-foreground hover:underline"
              onClick={() => setAll((v) => !v)}
            >
              {all ? 'Show fewer' : `+${row.rules.length - SHOWN} more`}
            </button>
          )}
        </div>
        {error && <p className="text-xs text-destructive">{(error as Error).message}</p>}
      </TableCell>
      {canEdit && (
        <TableCell>
          <div className="flex justify-end">
            {editable && row.primary === false && row.subNameId && (
              <Button
                size="sm"
                variant="ghost"
                title="The descriptions its names share go to this one"
                disabled={primary.isPending}
                onClick={() => primary.mutate(row.subNameId!)}
              >
                <Star className="size-4" /> Make primary
              </Button>
            )}
            {editable && !row.isMix && (
              <Button
                size="sm"
                variant="ghost"
                title="Add a bank description"
                onClick={() => onDescription(null)}
              >
                <Plus className="size-4" />
              </Button>
            )}
            {editable && (
              <Button size="sm" variant="ghost" title="Edit" onClick={onEdit}>
                <Pencil className="size-4" />
              </Button>
            )}
            {(row.type === 'Vendor' || row.type === 'Customer') && (
              <Button
                size="sm"
                variant="ghost"
                title={row.active ? 'Make inactive' : 'Make active'}
                aria-label={row.active ? 'Make inactive' : 'Make active'}
                onClick={onActive}
              >
                {row.active ? <PowerOff className="size-4" /> : <Power className="size-4" />}
              </Button>
            )}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}
