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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbBankAccount, QbBankItem, QbBanks } from '@/api/quickbooksBooks';
import { useSetupQbBank } from '@/hooks/quickbooks-books/useSetupQbBank';

const SKIP = 'skip';
const CREATE = 'create';

interface Pick {
  startDate: string;
  goes: string;
}

/** The first day of each bank account and the QuickBooks account it goes to. */
export function QbBankSetupDialog({
  companyId,
  item,
  banks,
  onClose,
}: {
  companyId: number;
  item: QbBankItem;
  banks: QbBanks;
  onClose: () => void;
}) {
  const save = useSetupQbBank(companyId);
  const first = (a: QbBankAccount): Pick => ({
    startDate: a.startDate ?? banks.today,
    goes: a.qboAccountId ?? a.suggestedQboAccountId ?? (a.startDate ? SKIP : CREATE),
  });
  const [picks, setPicks] = useState<Record<number, Pick>>(() =>
    Object.fromEntries(item.accounts.map((a) => [a.id, first(a)])),
  );
  const pickOf = (a: QbBankAccount) => picks[a.id] ?? first(a);
  const set = (a: QbBankAccount, change: Partial<Pick>) =>
    setPicks((all) => ({ ...all, [a.id]: { ...pickOf(a), ...change } }));
  const labels = {
    [SKIP]: 'Do not send this account',
    [CREATE]: 'Make a new account in QuickBooks',
    ...Object.fromEntries(banks.choices.map((c) => [c.id, `${c.name} · ${c.type}`])),
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Account setup — {item.institutionName ?? 'bank'}</DialogTitle>
          <DialogDescription>
            From which day each account&rsquo;s transactions are entered in QuickBooks, and where.
            One QuickBooks already has is linked, not entered twice. Nothing is sent until this is
            saved.
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
          {item.accounts.map((a) => (
            <div key={a.id} className="flex flex-col gap-1.5">
              <Label htmlFor={`qb-start-${a.id}`}>
                {a.name}
                {a.mask ? ` ••${a.mask}` : ''}
              </Label>
              <Select
                items={labels}
                value={pickOf(a).goes}
                onValueChange={(v) => v && set(a, { goes: v })}
              >
                <SelectTrigger className="w-full" aria-label="QuickBooks account">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {Object.entries(labels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {pickOf(a).goes !== SKIP && (
                <Input
                  id={`qb-start-${a.id}`}
                  type="date"
                  min={banks.minStart}
                  max={banks.today}
                  value={pickOf(a).startDate}
                  onChange={(e) => set(a, { startDate: e.target.value })}
                />
              )}
            </div>
          ))}
          {!item.accounts.length && (
            <p className="text-sm text-muted-foreground">This bank shared no accounts.</p>
          )}
        </div>
        {save.isError && (
          <p className="text-sm text-destructive">{(save.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            disabled={
              save.isPending ||
              !item.accounts.length ||
              item.accounts.some((a) => pickOf(a).goes !== SKIP && !pickOf(a).startDate)
            }
            onClick={() =>
              save.mutate(
                {
                  itemId: item.id,
                  accounts: item.accounts.map((a) => {
                    const { goes, startDate } = pickOf(a);
                    return {
                      id: a.id,
                      startDate: goes === SKIP ? null : startDate,
                      qboAccountId: goes === SKIP || goes === CREATE ? null : goes,
                      ...(goes === CREATE ? { create: true } : {}),
                    };
                  }),
                },
                { onSuccess: onClose },
              )
            }
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
