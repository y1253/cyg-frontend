import { Pencil, Plus, Star, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import type { QbRule } from '@/api/quickbooksBooks';
import { useRemoveQbRule } from '@/hooks/quickbooks-books/useRemoveQbRule';
import { useSetQbPrimary } from '@/hooks/quickbooks-books/useSetQbPrimary';

const TYPES: Record<string, string> = {
  Vendor: 'Supplier',
  Customer: 'Customer',
  Employee: 'Employee',
};
const SHOWN = 4;

/** One QuickBooks name with its category and the bank descriptions that give it. */
export function QbRuleRow({
  companyId,
  row,
  canEdit,
  onEdit,
  onAddRule,
}: {
  companyId: number;
  row: QbRule;
  canEdit: boolean;
  onEdit: () => void;
  onAddRule: () => void;
}) {
  const primary = useSetQbPrimary(companyId);
  const remove = useRemoveQbRule(companyId);
  const error = primary.error ?? remove.error;
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{row.name}</span>
          {row.primary && (
            <Badge className="bg-[#2CA01C] text-white hover:bg-[#2CA01C]">Primary</Badge>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          {TYPES[row.type ?? ''] ?? ''} · {row.count} transactions
          {row.last ? `, last ${new Date(`${row.last}T00:00:00`).toLocaleDateString()}` : ''}
        </div>
      </TableCell>
      <TableCell>
        {row.isMix ? (
          <span className="text-xs text-muted-foreground">Several categories</span>
        ) : row.category ? (
          <Badge variant="outline" className="font-normal">
            {row.category}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="max-w-96 whitespace-normal">
        <div className="flex flex-wrap items-center gap-1">
          {row.rules.slice(0, SHOWN).map((r) => (
            <Badge key={r.id} variant="secondary" className="max-w-full gap-1 font-normal">
              <span className="truncate" title={r.text}>
                {r.kind === 'CONTAINS' ? `contains “${r.text}”` : r.text}
              </span>
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Remove ${r.text}`}
                  className="shrink-0"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(r.id)}
                >
                  <X className="size-3" />
                </button>
              )}
            </Badge>
          ))}
          {row.rules.length > SHOWN && (
            <span
              className="text-xs text-muted-foreground"
              title={row.rules
                .slice(SHOWN)
                .map((r) => r.text)
                .join('\n')}
            >
              +{row.rules.length - SHOWN} more
            </span>
          )}
        </div>
        {error && <p className="text-xs text-destructive">{(error as Error).message}</p>}
      </TableCell>
      {canEdit && (
        <TableCell>
          <div className="flex justify-end">
            {row.primary === false && row.subNameId && (
              <Button
                size="sm"
                variant="ghost"
                title="New transactions of this name get this one"
                disabled={primary.isPending}
                onClick={() => primary.mutate(row.subNameId!)}
              >
                <Star className="size-4" /> Make primary
              </Button>
            )}
            {!row.isMix && (
              <Button size="sm" variant="ghost" title="Add a bank description" onClick={onAddRule}>
                <Plus className="size-4" />
              </Button>
            )}
            <Button size="sm" variant="ghost" title="Edit" onClick={onEdit}>
              <Pencil className="size-4" />
            </Button>
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}
