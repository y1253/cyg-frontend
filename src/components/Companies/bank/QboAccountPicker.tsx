import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BankAccount } from '@/api/bankFeeds';
import { AUTO, CREATE, optionProblem, qboTypeFor, type QboOption, type QboPick } from '@/lib/qbo-account-pick';

const GROUPS = [
  { type: 'Bank', label: 'Bank accounts' },
  { type: 'Credit Card', label: 'Credit cards' },
];

const nameOf = (o: QboOption) => (o.acctNum ? `${o.name} (${o.acctNum})` : o.name);

/**
 * Request #46 (2026-12-22): which QuickBooks account one bank account's transactions go to —
 * one QuickBooks has (bank accounts and credit cards apart), a new one, or automatic.
 */
export function QboAccountPicker({
  account,
  options,
  picks,
  onChange,
}: {
  account: BankAccount;
  options: QboOption[];
  /** Every account's pick in this dialog — one QuickBooks account is never picked twice. */
  picks: Record<number, QboPick>;
  onChange: (pick: QboPick) => void;
}) {
  const pick = picks[account.id];
  const type = qboTypeFor(account.kind);
  const chosen = options.find((o) => o.id === pick.value);
  const shown =
    pick.value === AUTO
      ? 'Automatic'
      : pick.value === CREATE
        ? `Create a new ${type.toLowerCase()} account`
        : chosen
          ? `${nameOf(chosen)} · ${chosen.type}`
          : 'An account QuickBooks no longer has';
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`qbo-${account.id}`} className="text-xs text-muted-foreground">
        QuickBooks account
      </Label>
      <Select value={pick.value} onValueChange={(v) => v && onChange({ ...pick, value: v })}>
        <SelectTrigger id={`qbo-${account.id}`} className="w-full">
          <span className="truncate">{shown}</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={AUTO}>Automatic — find it in QuickBooks, else create it</SelectItem>
          {GROUPS.map((g) => {
            const list = options.filter((o) => o.type === g.type);
            if (!list.length) return null;
            return (
              <SelectGroup key={g.type}>
                <SelectLabel>{g.label}</SelectLabel>
                {list.map((o) => {
                  const problem = optionProblem(o, account, picks);
                  return (
                    <SelectItem key={o.id} value={o.id} disabled={!!problem}>
                      {nameOf(o)} · {o.type}
                      {problem && ` — ${problem}`}
                    </SelectItem>
                  );
                })}
              </SelectGroup>
            );
          })}
          <SelectItem value={CREATE}>Create a new {type.toLowerCase()} account…</SelectItem>
        </SelectContent>
      </Select>
      {pick.value === CREATE && (
        <Input
          aria-label="Name of the new QuickBooks account"
          placeholder="Name in QuickBooks"
          maxLength={100}
          value={pick.name}
          onChange={(e) => onChange({ ...pick, name: e.target.value })}
        />
      )}
      {account.qboAccountId && pick.value !== account.qboAccountId && (
        <p className="text-xs text-muted-foreground">
          Transactions already in QuickBooks stay in the account they are in.
        </p>
      )}
    </div>
  );
}
