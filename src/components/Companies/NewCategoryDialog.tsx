import { useState } from 'react';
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CategoryType } from '@/api/customerNames';
import { useCreateCategory } from '@/hooks/customer-rules/useCreateCategory';

const TYPES: Record<CategoryType, string> = {
  ASSET: 'Asset',
  LIABILITY: 'Liability',
  EQUITY: 'Equity',
  EXPENSE: 'Expense',
  INCOME: 'Income',
};

/**
 * step8 (2026-12-02): a new category of the book, with its kind (QuickBooks' Asset / Liability /
 * Equity / Expense / Income). The customer API makes it in QuickBooks too while sending to
 * QuickBooks is on (else the first row pushed under it does). `onCreated` gets its name.
 */
export function NewCategoryDialog({
  companyId,
  open,
  onOpenChange,
  onCreated,
}: {
  companyId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (name: string) => void;
}) {
  const create = useCreateCategory(companyId);
  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>('EXPENSE');

  const close = (next: boolean) => {
    if (!next) {
      setName('');
      setType('EXPENSE');
      create.reset();
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            create.mutate(
              { name: name.trim(), type },
              {
                onSuccess: (made) => {
                  onCreated(made.name);
                  close(false);
                },
              },
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>New category</DialogTitle>
            <DialogDescription>
              Added to this book's categories and to QuickBooks' chart of accounts.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-category-name">Name</Label>
            <Input
              id="new-category-name"
              autoFocus
              value={name}
              maxLength={100}
              placeholder="e.g. Software subscriptions"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Type</Label>
            <Select
              items={TYPES}
              value={type}
              onValueChange={(v) => v && setType(v as CategoryType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TYPES).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {create.error instanceof Error && (
            <p className="text-sm text-destructive">{create.error.message}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || create.isPending}>
              {create.isPending ? 'Adding…' : 'Add category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
