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
import { useQboBankAccounts } from '@/hooks/bank/useQboBankAccounts';
import { useSetBankAccounts } from '@/hooks/bank/useSetBankAccounts';
import { CREATE, initialPick, sentElsewhere, setupOf, type QboPick } from '@/lib/qbo-account-pick';
import { QboAccountPicker } from './QboAccountPicker';

/**
 * Each account's first day in the books (blank = all the history Plaid gives) and, request #46,
 * the QuickBooks account its transactions go to. Opens right after a bank is connected.
 */
export function AccountSetupDialog({
  companyId,
  item,
  onClose,
}: {
  companyId: number;
  item: BankItem | null;
  onClose: () => void;
}) {
  const save = useSetBankAccounts(companyId);
  const [dates, setDates] = useState<Record<number, string>>({});
  const [picks, setPicks] = useState<Record<number, QboPick>>({});
  const qbo = useQboBankAccounts(companyId, item !== null);
  const [forItem, setForItem] = useState<number | null>(null);
  if (item && forItem !== item.id) {
    setForItem(item.id);
    setDates(Object.fromEntries(item.accounts.map((a) => [a.id, a.startDate ?? ''])));
    setPicks(Object.fromEntries(item.accounts.map((a) => [a.id, initialPick(a)])));
  }
  // Opened again, it starts from what is saved.
  const close = () => {
    setForItem(null);
    save.reset();
    onClose();
  };
  const connected = qbo.data?.connected ?? false;
  const unnamed = connected && Object.values(picks).some((p) => p.value === CREATE && !p.name.trim());
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Account setup — {item?.institutionName ?? 'bank'}</DialogTitle>
          <DialogDescription>
            The first day of each account that goes into the books (and to QuickBooks when that
            is on). Leave it blank for all the history the bank gives (from{' '}
            {item?.earliestDate}). Nothing is filed until this is saved.
            {connected && ' Pick the QuickBooks account each one goes to, or leave it automatic.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
          {item?.accounts.map((a) => (
            <div key={a.id} className="flex flex-col gap-1.5">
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
              {connected && picks[a.id] && (
                <QboAccountPicker
                  account={a}
                  options={qbo.data!.accounts}
                  picks={picks}
                  sent={qbo.data!.sent?.[a.id]}
                  onChange={(p) => setPicks((all) => ({ ...all, [a.id]: p }))}
                />
              )}
            </div>
          ))}
        </div>
        {qbo.isLoading && (
          <p className="text-xs text-muted-foreground">Loading the QuickBooks accounts…</p>
        )}
        {(qbo.isError || (qbo.data && !connected)) && (
          <p className="text-xs text-muted-foreground">
            {qbo.isError ? (qbo.error as Error).message : qbo.data?.reason} The QuickBooks account
            can&rsquo;t be picked now.
          </p>
        )}
        {save.isError && (
          <p className="text-sm text-destructive">{(save.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || !item || qbo.isLoading || unnamed}
            onClick={() =>
              item &&
              save.mutate(
                {
                  itemId: item.id,
                  accounts: item.accounts.map((a) => ({
                    id: a.id,
                    startDate: dates[a.id] || null,
                    ...(connected && picks[a.id]
                      ? setupOf(a, picks[a.id], sentElsewhere(qbo.data?.sent?.[a.id], picks[a.id]))
                      : {}),
                  })),
                },
                { onSuccess: close },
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
