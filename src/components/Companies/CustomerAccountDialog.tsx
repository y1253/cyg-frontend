import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SearchInput } from '@/components/ui/SearchInput';
import { useCustomers } from '@/hooks/customers/useCustomers';
import { useSetCompanyCustomer } from '@/hooks/companies/useSetCompanyCustomer';
import { cn } from '@/lib/utils';

const SHOWN = 50;

/**
 * step8 (#22, ADMIN): change or remove the cygfinance.com account a company belongs to.
 * A business whose books already hold statements / transactions is refused by the server
 * (its message is shown) — the books would be left on the old account.
 */
export function CustomerAccountDialog({
  open,
  onOpenChange,
  companyId,
  current,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: number;
  current: { id: number; name: string; email: string | null } | null;
}) {
  const { data: customers, isLoading, isError } = useCustomers();
  const save = useSetCompanyCustomer(companyId);
  const [q, setQ] = useState('');
  // undefined = not changed yet; null = "No customer account".
  const [picked, setPicked] = useState<number | null | undefined>(undefined);
  const selected = picked === undefined ? (current?.id ?? null) : picked;

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (customers ?? [])
      .filter((c) => !c.deletedAt)
      .filter(
        (c) =>
          !needle ||
          c.name.toLowerCase().includes(needle) ||
          (c.email ?? '').toLowerCase().includes(needle) ||
          (c.phone ?? '').includes(needle),
      );
  }, [customers, q]);

  const close = (next: boolean) => {
    if (!next) {
      setQ('');
      setPicked(undefined);
      save.reset();
    }
    onOpenChange(next);
  };

  const unchanged = selected === (current?.id ?? null);

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Customer account</DialogTitle>
          <DialogDescription>
            The cygfinance.com account this business belongs to. Its owner sees the business, its
            books and its communications on the site.
          </DialogDescription>
        </DialogHeader>

        <SearchInput
          value={q}
          onChange={setQ}
          placeholder="Search by name, email or phone"
          className="h-9 text-sm"
        />

        <div className="max-h-72 overflow-y-auto rounded-md border">
          <Row
            active={selected === null}
            onClick={() => setPicked(null)}
            title="No customer account"
            sub="The business belongs to nobody on cygfinance.com"
          />
          {isLoading && <p className="px-3 py-2 text-sm text-muted-foreground">Loading…</p>}
          {isError && <p className="px-3 py-2 text-sm text-destructive">Could not load customers.</p>}
          {matches.slice(0, SHOWN).map((c) => (
            <Row
              key={c.id}
              active={selected === c.id}
              onClick={() => setPicked(c.id)}
              title={c.name || '(no name)'}
              sub={[c.email, c.phone].filter(Boolean).join(' · ') || `#${c.id}`}
            />
          ))}
          {matches.length > SHOWN && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {matches.length - SHOWN} more — type to narrow the list.
            </p>
          )}
        </div>

        {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={unchanged || save.isPending}
            onClick={() => save.mutate(selected, { onSuccess: () => close(false) })}
          >
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({
  active,
  onClick,
  title,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-muted/60',
        active && 'bg-teal-50',
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{sub}</p>
      </div>
      {active && <Check size={16} className="shrink-0 text-teal-600" />}
    </button>
  );
}
