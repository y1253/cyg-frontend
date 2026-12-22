import { useState } from 'react';
import { MessageSquareText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConnectNumberDialog } from '@/components/Companies/ConnectNumberDialog';
import { useBuyIntakeNumber } from '@/hooks/intake/useBuyIntakeNumber';
import { useIntakeNumbers } from '@/hooks/intake/useIntakeNumbers';
import { formatE164 } from '@/lib/phone';
import { fmtDateTime } from '../customer-format';
import { NumberCard } from './NumberCard';

/**
 * The numbers customers text receipts to. Each one is a SignalWire number bought here; a
 * text from the phone on a customer's account is filed into their bookkeeping like an
 * upload (picture, PDF, voice note or plain words). Every active number is listed on
 * cygfinance.com. Several numbers are fine — they all work the same. An admin can also turn
 * WhatsApp on for a number: customers can then text it OR WhatsApp it, and the site says so.
 */
export function IntakeNumbersPanel() {
  const { data: numbers = [], isLoading, isError } = useIntakeNumbers();
  const buy = useBuyIntakeNumber();
  const [buying, setBuying] = useState(false);
  const active = numbers.filter((n) => !n.releasedAt);
  const released = numbers.filter((n) => n.releasedAt);

  return (
    <div className="flex flex-col gap-5">
      <Card className="border-indigo-100">
        <CardContent className="flex flex-wrap items-center gap-4 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <MessageSquareText size={20} />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">How it works</p>
            <p className="text-muted-foreground">
              Customers text (or WhatsApp, where it is on) a photo, PDF, voice note or a few words to any number below.
              We match the sender to the phone on their account and file it like an upload. Nothing is sent back.
            </p>
          </div>
          <Button onClick={() => setBuying(true)} className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700">
            <Plus size={15} /> Buy a number
          </Button>
        </CardContent>
      </Card>

      {isError && <p className="text-sm text-destructive">Could not load the numbers.</p>}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !active.length ? (
        <div className="rounded-xl border border-dashed border-indigo-200 bg-white/60 px-6 py-12 text-center">
          <p className="font-medium">No number connected</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Buy one and it appears on cygfinance.com for customers to text.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {active.map((n) => (
            <NumberCard key={n.id} n={n} />
          ))}
        </div>
      )}

      {released.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Disconnected</h3>
          <ul className="divide-y rounded-xl border bg-white/60 text-sm">
            {released.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-muted-foreground">
                <span className="font-medium tabular-nums">{formatE164(n.phoneNumber)}</span>
                {n.label && <span>{n.label}</span>}
                <span className="ml-auto text-xs">
                  {fmtDateTime(n.createdAt)} → {fmtDateTime(n.releasedAt!)}
                  {n.providerReleaseAfter && ' · released at SignalWire later'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConnectNumberDialog
        open={buying}
        onOpenChange={setBuying}
        companyId={0}
        companyCountry="CANADA"
        title="Buy a number for receipts"
        purchase={buy}
      />
    </div>
  );
}
