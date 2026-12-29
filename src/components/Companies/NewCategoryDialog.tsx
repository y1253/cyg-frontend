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

const TYPES: Record<CategoryType, string> = {
  ASSET: 'Asset',
  LIABILITY: 'Liability',
  EQUITY: 'Equity',
  EXPENSE: 'Expense',
  INCOME: 'Income',
};

/** The save of a `useMutation`: `useCreateCategory` or `useCreateQbCategory`. */
interface CreateCategory {
  mutate: (
    v: { name: string; type: CategoryType },
    options: { onSuccess: (made: { name: string; existing?: boolean }) => void },
  ) => void;
  reset: () => void;
  isPending: boolean;
  error: unknown;
}

/**
 * step8 (2026-12-02): a new category, with its kind (QuickBooks' Asset / Liability / Equity /
 * Expense / Income). `create` saves it: the customer API's (made in QuickBooks too while sending
 * is on, else by the first row pushed under it), or step11 the company's own QuickBooks books.
 * `onCreated` gets its name.
 */
export function NewCategoryDialog({
  create,
  initialName = '',
  open,
  onOpenChange,
  onCreated,
}: {
  create: CreateCategory;
  /** What was typed in the list it is opened from. */
  initialName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [type, setType] = useState<CategoryType>('EXPENSE');
  /** QuickBooks had it already: said before the window closes. */
  const [had, setHad] = useState<string | null>(null);

  const close = (next: boolean) => {
    if (!next) {
      setName('');
      setType('EXPENSE');
      setHad(null);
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
            // It can be opened from inside another form: that one is not submitted.
            e.stopPropagation();
            if (had) return close(false);
            if (!name.trim()) return;
            create.mutate(
              { name: name.trim(), type },
              {
                onSuccess: (made) => {
                  onCreated(made.name);
                  if (made.existing) setHad(made.name);
                  else close(false);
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
              onChange={(e) => {
                setName(e.target.value);
                setHad(null);
              }}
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
          {had && (
            <p className="text-sm">
              QuickBooks already has &ldquo;{had}&rdquo;, so that one is used. No new one was made.
            </p>
          )}
          {create.error instanceof Error && (
            <p className="text-sm text-destructive">{create.error.message}</p>
          )}
          <DialogFooter>
            {!had && (
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={!name.trim() || create.isPending}>
              {create.isPending ? 'Adding…' : had ? 'OK' : 'Add category'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
