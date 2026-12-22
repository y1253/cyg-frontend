import { useMemo, useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { BankCategory, BankTransactionRow } from '@/api/bankTransactions';
import { useEditBankTransaction } from '@/hooks/bank/useEditBankTransaction';
import { TYPE_LABELS } from '@/components/Companies/account-type-labels';

export function BankTransactionEditDialog({
  companyId,
  row,
  categories,
  onClose,
}: {
  companyId: number;
  row: BankTransactionRow;
  categories: BankCategory[];
  onClose: () => void;
}) {
  const edit = useEditBankTransaction(companyId);
  const [name, setName] = useState(row.name ?? '');
  const [category, setCategory] = useState(row.category);
  const [scope, setScope] = useState<'ALWAYS' | 'ONCE'>('ALWAYS');
  const groups = useMemo(() => {
    const byType = new Map<string, BankCategory[]>();
    for (const c of categories) byType.set(c.type, [...(byType.get(c.type) ?? []), c]);
    return [...byType.entries()];
  }, [categories]);
  const labels = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.name, c.name])),
    [categories],
  );
  const nameChanged = name.trim() !== '' && name.trim() !== (row.name ?? '');
  const categoryChanged = category !== row.category;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit transaction</DialogTitle>
          <DialogDescription>
            Saved through the customer&rsquo;s books on cygfinance.com — a category is the
            name&rsquo;s category for all its transactions. When QuickBooks is on, the change is
            updated there too.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameChanged && !categoryChanged) return onClose();
            edit.mutate(
              {
                id: row.id,
                ...(nameChanged ? { name: name.trim() } : {}),
                ...(categoryChanged ? { category } : {}),
                scope,
              },
              { onSuccess: onClose },
            );
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="txn-name">Name</Label>
            <Input id="txn-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {nameChanged && (
            <div className="flex flex-col gap-1.5">
              <Label>The new name is for</Label>
              <div className="flex gap-2">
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
            <Label>Category</Label>
            <Select items={labels} value={category} onValueChange={(v) => v && setCategory(v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {groups.map(([type, list]) => (
                  <SelectGroup key={type}>
                    <SelectLabel>{TYPE_LABELS[type] ?? type}</SelectLabel>
                    {list.map((c) => (
                      <SelectItem key={c.name} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          {edit.isError && (
            <p className="text-sm text-destructive">{(edit.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={edit.isPending}>
              {edit.isPending && <Loader2 className="size-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
