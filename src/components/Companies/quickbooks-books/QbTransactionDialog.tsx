import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { QbOption, QbOptions, QbTransaction, QbTransactionEdit } from '@/api/quickbooksBooks';
import { useEditQbTransaction } from '@/hooks/quickbooks-books/useEditQbTransaction';
import { QbCategorySelect } from './QbCategorySelect';
import { QbOptionSelect } from './QbOptionSelect';

const idOf = (options: QbOption[], name: string | null) =>
  options.find((o) => o.name === name)?.id ?? null;

/** Edits one transaction in QuickBooks: only what was changed is sent. */
export function QbTransactionDialog({
  companyId,
  row,
  options,
  onClose,
}: {
  companyId: number;
  row: QbTransaction;
  options: QbOptions;
  onClose: () => void;
}) {
  const edit = useEditQbTransaction(companyId);
  const was = {
    classId: idOf(options.classes, row.className),
    locationId: idOf(options.locations, row.locationName),
    customerId: idOf(options.customers, row.customerName),
    taxCodeId: idOf(options.taxCodes, row.taxCode),
  };
  const [name, setName] = useState(row.name ?? '');
  const [category, setCategory] = useState(row.category);
  const [memo, setMemo] = useState(row.description);
  const [refs, setRefs] = useState(was);
  const [scope, setScope] = useState<'ALWAYS' | 'ONCE'>('ALWAYS');
  const split = row.parts.length > 0;
  const nameChanged = !!name.trim() && name.trim() !== (row.name ?? '');
  const categoryChanged = !split && category !== row.category;

  const save = () => {
    const change: QbTransactionEdit = {
      ...(nameChanged ? { name: name.trim() } : {}),
      ...(categoryChanged ? { category } : {}),
      ...(nameChanged || categoryChanged ? { scope } : {}),
      ...(memo.trim() !== row.description ? { memo: memo.trim() } : {}),
    };
    for (const key of ['classId', 'locationId', 'customerId', 'taxCodeId'] as const)
      if (refs[key] !== was[key]) change[key] = refs[key];
    if (!Object.keys(change).length) return onClose();
    edit.mutate({ id: row.id, edit: change }, { onSuccess: onClose });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !edit.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit transaction</DialogTitle>
          <DialogDescription>
            Saved in QuickBooks at once. A name with several categories is one QuickBooks name per
            category — a new category makes a new one.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qb-name">Name</Label>
            <Input
              id="qb-name"
              list="qb-names"
              autoComplete="off"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <datalist id="qb-names">
              {options.names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qb-category">Category</Label>
            {split ? (
              <p className="text-xs text-muted-foreground">
                Split into {row.parts.map((p) => p.category).join(', ')} — change it with Split.
              </p>
            ) : (
              <QbCategorySelect
                companyId={companyId}
                id="qb-category"
                categories={options.categories}
                value={category}
                onChange={setCategory}
              />
            )}
          </div>
          {(nameChanged || categoryChanged) && !split && (
            <div className="flex flex-col gap-1.5">
              <Label>This change is for</Label>
              <div className="flex flex-wrap gap-2">
                {(['ALWAYS', 'ONCE'] as const).map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant={scope === s ? 'default' : 'outline'}
                    onClick={() => setScope(s)}
                  >
                    {s === 'ALWAYS' ? 'Every transaction like this' : 'Only this transaction'}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qb-memo">Description</Label>
            <Input
              id="qb-memo"
              maxLength={512}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            {row.bankDescription && (
              <p className="text-xs text-muted-foreground">Bank: {row.bankDescription}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <QbOptionSelect
              id="qb-class"
              label="Class"
              options={options.classes}
              value={refs.classId}
              onChange={(classId) => setRefs((r) => ({ ...r, classId }))}
            />
            <QbOptionSelect
              id="qb-location"
              label="Location"
              options={options.locations}
              value={refs.locationId}
              onChange={(locationId) => setRefs((r) => ({ ...r, locationId }))}
            />
            {row.type === 'Purchase' && (
              <QbOptionSelect
                id="qb-customer"
                label="Customer"
                options={options.customers}
                value={refs.customerId}
                onChange={(customerId) => setRefs((r) => ({ ...r, customerId }))}
              />
            )}
            <QbOptionSelect
              id="qb-tax"
              label="Tax code"
              options={options.taxCodes}
              value={refs.taxCodeId}
              onChange={(taxCodeId) => setRefs((r) => ({ ...r, taxCodeId }))}
            />
          </div>
          {edit.isError && (
            <p className="text-sm text-destructive">{(edit.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={edit.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={edit.isPending}>
              {edit.isPending && <Loader2 className="size-4 animate-spin" />}
              {edit.isPending ? 'Saving in QuickBooks…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
