import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { BankAccount } from '@/api/bankFeeds';
import { AUTO, CREATE, optionProblem, qboTypeFor, sentElsewhere, type QboOption, type QboPick } from '@/lib/qbo-account-pick';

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
  sent,
  onChange,
}: {
  account: BankAccount;
  options: QboOption[];
  /** Every account's pick in this dialog — one QuickBooks account is never picked twice. */
  picks: Record<number, QboPick>;
  /** QuickBooks account id → how many of this account's transactions are there already. */
  sent?: Record<string, number>;
  onChange: (pick: QboPick) => void;
}) {
  const pick = picks[account.id];
  const type = qboTypeFor(account.kind);
  const elsewhere = sentElsewhere(sent, pick);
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
      {elsewhere > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-muted-foreground">
            {elsewhere} transaction{elsewhere === 1 ? ' is' : 's are'} already in another QuickBooks
            account:
          </p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Transactions already sent">
            {[
              { move: false, text: 'Leave them there' },
              { move: true, text: `Move ${elsewhere === 1 ? 'it' : `the ${elsewhere}`} here too` },
            ].map((c) => (
              <Button
                key={c.text}
                type="button"
                size="sm"
                variant={!!pick.moveSent === c.move ? 'default' : 'outline'}
                aria-pressed={!!pick.moveSent === c.move}
                onClick={() => onChange({ ...pick, moveSent: c.move })}
              >
                {c.text}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
