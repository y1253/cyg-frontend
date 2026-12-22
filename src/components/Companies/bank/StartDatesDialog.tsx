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
import type { BankItem } from '@/api/bankFeeds';
import { useSetBankStartDates } from '@/hooks/bank/useSetBankStartDates';

/** Each account's first day in the books — blank = all the history Plaid gives. */
export function StartDatesDialog({
  companyId,
  item,
  onClose,
}: {
  companyId: number;
  item: BankItem | null;
  onClose: () => void;
}) {
  const save = useSetBankStartDates(companyId);
  const [dates, setDates] = useState<Record<number, string>>({});
  const [forItem, setForItem] = useState<number | null>(null);
  if (item && forItem !== item.id) {
    setForItem(item.id);
    setDates(Object.fromEntries(item.accounts.map((a) => [a.id, a.startDate ?? ''])));
  }
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start dates — {item?.institutionName ?? 'bank'}</DialogTitle>
          <DialogDescription>
            The first day of each account that goes into the books (and to QuickBooks when that
            is on). Leave it blank for all the history the bank gives (from{' '}
            {item?.earliestDate}). Nothing is filed until this is saved.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {item?.accounts.map((a) => (
            <div key={a.id} className="flex flex-col gap-1">
              <Label htmlFor={`start-${a.id}`}>
                {a.name}
                {a.mask ? ` ••${a.mask}` : ''}
              </Label>
              <Input
                id={`start-${a.id}`}
                type="date"
                min={item.earliestDate}
                value={dates[a.id] ?? ''}
                onChange={(e) => setDates((d) => ({ ...d, [a.id]: e.target.value }))}
              />
            </div>
          ))}
        </div>
        {save.isError && (
          <p className="text-sm text-destructive">{(save.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || !item}
            onClick={() =>
              item &&
              save.mutate(
                {
                  itemId: item.id,
                  accounts: item.accounts.map((a) => ({
                    id: a.id,
                    startDate: dates[a.id] || null,
                  })),
                },
                { onSuccess: onClose },
              )
            }
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
