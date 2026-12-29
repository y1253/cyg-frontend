import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { QbProduct } from '@/api/quickbooksReceipts';
import { useChangeQbProduct } from '@/hooks/quickbooks-books/useChangeQbProduct';
import { useQbOptions } from '@/hooks/quickbooks-books/useQbOptions';
import { QbCategorySelect } from './QbCategorySelect';

/** A product's name and the category it always goes in. */
export function QbProductDialog({
  companyId,
  product: p,
  onClose,
}: {
  companyId: number;
  product: QbProduct;
  onClose: () => void;
}) {
  const change = useChangeQbProduct(companyId);
  const options = useQbOptions(companyId, true);
  const [name, setName] = useState(p.name);
  const [category, setCategory] = useState(p.category ?? p.usual);
  const [past, setPast] = useState(false);
  const ready = !!name.trim() && !!category;
  return (
    <Dialog open onOpenChange={(o) => !o && !change.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words">{p.name}</DialogTitle>
          <DialogDescription>
            Every new receipt files this product there, whatever store it is from.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="product-name">Name</Label>
          <Input
            id="product-name"
            maxLength={191}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="product-category">Category</Label>
          <QbCategorySelect
            id="product-category"
            companyId={companyId}
            categories={options.data?.categories ?? []}
            value={category}
            onChange={setCategory}
          />
        </div>
        {p.past > 0 && (
          <Label className="flex items-start gap-2 text-sm font-normal">
            <Checkbox checked={past} onCheckedChange={(v) => setPast(v === true)} />
            <span>
              Also change the {p.past} past {p.past === 1 ? 'transaction' : 'transactions'} in
              QuickBooks. One whose split was changed by hand is left alone.
            </span>
          </Label>
        )}
        {(change.error ?? options.error) && (
          <p className="text-sm text-destructive">
            {((change.error ?? options.error) as Error).message}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={change.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!ready || change.isPending}
            onClick={() =>
              change.mutate(
                { action: 'edit', id: p.id, name: name.trim(), category: category!, past },
                { onSuccess: onClose },
              )
            }
          >
            {change.isPending && <Loader2 className="size-4 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
