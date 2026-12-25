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
import type { QbOptions, QbRule } from '@/api/quickbooksBooks';
import { useEditQbName } from '@/hooks/quickbooks-books/useEditQbName';
import { QbCategorySelect } from './QbCategorySelect';

/** Renames a QuickBooks name, or moves everything under it to another category. */
export function QbNameDialog({
  companyId,
  row,
  options,
  depositsHeld,
  onClose,
}: {
  companyId: number;
  row: QbRule;
  options: QbOptions;
  depositsHeld: boolean;
  onClose: () => void;
}) {
  const edit = useEditQbName(companyId);
  const [name, setName] = useState(row.name);
  const [category, setCategory] = useState(row.category || null);
  const hasCategory = !row.isMix;
  const nameChanged = !!name.trim() && name.trim() !== row.name;
  const categoryChanged = hasCategory && !!category && category !== row.category;
  return (
    <Dialog open onOpenChange={(o) => !o && !edit.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit {row.name}</DialogTitle>
          <DialogDescription>
            QuickBooks is changed at once: the name itself, and the category of the transactions
            under it.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameChanged && !categoryChanged) return onClose();
            edit.mutate(
              {
                row,
                edit: {
                  ...(nameChanged ? { name: name.trim() } : {}),
                  ...(categoryChanged ? { category: category! } : {}),
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="qb-rule-name">Name</Label>
            <Input
              id="qb-rule-name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {hasCategory && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="qb-rule-category">Category</Label>
              <QbCategorySelect
                companyId={companyId}
                id="qb-rule-category"
                categories={options.categories}
                value={category}
                onChange={setCategory}
              />
              {row.leftover && (
                <p className="text-xs text-muted-foreground">
                  {row.name} holds this category itself then. Its other names stay as they are.
                </p>
              )}
              {categoryChanged && row.count > 0 && (
                <p className="text-xs text-muted-foreground">
                  Its transactions move to this category in QuickBooks, except those edited one by
                  one, split, or with products{depositsHeld ? ', and deposits' : ''}.
                </p>
              )}
            </div>
          )}
          {edit.isError && (
            <p className="text-sm text-destructive">{(edit.error as Error).message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={edit.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={edit.isPending}>
              {edit.isPending && <Loader2 className="size-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
