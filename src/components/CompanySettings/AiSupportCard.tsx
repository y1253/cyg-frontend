import { useState } from 'react';
import { Mail, Plus } from 'lucide-react';
import { ConnectNumberDialog } from '@/components/Companies/ConnectNumberDialog';
import { NumberCard } from '@/components/Customers/intake/NumberCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSupportEmails } from '@/hooks/ai-support/useSupportEmails';
import { useBuyIntakeNumber } from '@/hooks/intake/useBuyIntakeNumber';
import { useIntakeNumbers } from '@/hooks/intake/useIntakeNumbers';

/** Request #94: where a company's owner reaches the AI. Not the customer site's receipt numbers. */
export function AiSupportCard() {
  const numbers = useIntakeNumbers('support');
  const emails = useSupportEmails();
  const buy = useBuyIntakeNumber('support');
  const [buying, setBuying] = useState(false);
  const active = (numbers.data ?? []).filter((n) => !n.releasedAt);
  const error = (numbers.error ?? emails.error) as Error | null;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-base">AI support for company owners</CardTitle>
        <Button size="sm" onClick={() => setBuying(true)}>
          <Plus size={15} /> Buy a number
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          The owner of a company can text, WhatsApp, call or email the AI about their own books and
          send receipts. Only the owner&rsquo;s phone and email on the company are answered. Every
          conversation is in that company&rsquo;s Communications.
        </p>
        {emails.data
          ?.filter((e) => e.active)
          .map((e) => (
            <p key={e.id} className="flex items-center gap-2 text-sm">
              <Mail className="size-4 text-muted-foreground" />
              <span className="font-medium break-all">{e.address}</span>
            </p>
          ))}
        {numbers.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : active.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((n) => (
              <NumberCard key={n.id} n={n} line="support" />
            ))}
          </div>
        ) : (
          !numbers.isError && (
            <p className="text-sm text-muted-foreground">
              No number yet: until one is bought, owners can only email.
            </p>
          )
        )}
        {error && <p className="text-sm text-destructive">{error.message}</p>}
      </CardContent>
      <ConnectNumberDialog
        open={buying}
        onOpenChange={setBuying}
        companyId={0}
        companyCountry="CANADA"
        title="Buy a number for AI support"
        purchase={buy}
      />
    </Card>
  );
}
