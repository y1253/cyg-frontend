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
import { QbFieldsInputs } from './QbFieldsInputs';
import { fieldEdits, fieldStateOf, fieldsChanged } from './qb-field-state';

/**
 * Renames a QuickBooks name, moves everything under it to another category, or gives it other
 * custom fields (request #78: one value of each, like its category).
 */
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
  const fieldsWere = fieldStateOf(row, options);
  const [fields, setFields] = useState(fieldsWere);
  const nameChanged = !!name.trim() && name.trim() !== row.name;
  const categoryChanged = hasCategory && !!category && category !== row.category;
  const fieldsTouched = hasCategory && fieldsChanged(fieldsWere, fields);
  // A split business's old name takes custom fields only with a category of its own.
  const fieldsAllowed = hasCategory && !(row.leftover && !category);
  return (
    <Dialog open onOpenChange={(o) => !o && !edit.isPending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {row.name}</DialogTitle>
          <DialogDescription>
            QuickBooks is changed at once: the name itself, and the category and custom fields of
            the transactions under it. A name has one value of each.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameChanged && !categoryChanged && !fieldsTouched) return onClose();
            edit.mutate(
              {
                row,
                edit: {
                  ...(nameChanged ? { name: name.trim() } : {}),
                  ...(categoryChanged ? { category: category! } : {}),
                  ...(fieldsTouched && fieldsAllowed ? fieldEdits(fields, options) : {}),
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
          {fieldsAllowed && (
            <div className="flex flex-col gap-2 rounded-md border p-3">
              <p className="text-sm font-medium">Custom fields</p>
              <QbFieldsInputs
                idPrefix="qb-name-fields"
                options={options}
                value={fields}
                onChange={setFields}
              />
              {fieldsTouched && row.count > 0 && (
                <p className="text-xs text-muted-foreground">
                  Its transactions get these in QuickBooks, except those edited one by one, split,
                  or with products{depositsHeld ? ', and deposits' : ''}. If another of its names
                  already has this category with these fields, they join it.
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
