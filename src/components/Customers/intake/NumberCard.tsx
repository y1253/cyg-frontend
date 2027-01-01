import { useState } from 'react';
import { Phone, Unplug } from 'lucide-react';
import type { IntakeNumber, NumberLine } from '@/api/intakeNumbers';
import { ReleaseLockedError } from '@/api/phone';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useReleaseIntakeNumber } from '@/hooks/intake/useReleaseIntakeNumber';
import { formatE164 } from '@/lib/phone';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { WhatsAppRow } from './WhatsAppRow';

interface NumberCardProps {
  n: IntakeNumber;
  line?: NumberLine;
}

export function NumberCard({ n, line = 'intake' }: NumberCardProps) {
  const release = useReleaseIntakeNumber(line);
  const support = line === 'support';
  const [confirm, setConfirm] = useState(false);
  const locked = release.error instanceof ReleaseLockedError ? release.error : null;

  return (
    <Card className="border-indigo-100">
      <CardContent className="flex flex-col gap-3 py-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Phone size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold tabular-nums">{formatE164(n.phoneNumber)}</p>
            <p className="text-xs text-muted-foreground">
              {[n.label, n.region, n.country].filter(Boolean).join(' · ') || (support ? 'AI support number' : 'Receipt number')} · connected{' '}
              {fmtDateTime(n.createdAt)}
            </p>
          </div>
          <Badge variant="outline" className="border-emerald-300 text-emerald-700">
            Live
          </Badge>
        </div>

        <WhatsAppRow n={n} line={line} />

        {locked ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p>{locked.message}</p>
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => release.reset()}>
                Keep it
              </Button>
              <Button
                size="sm"
                disabled={release.isPending}
                onClick={() => release.mutate({ id: n.id, deferIfLocked: true })}
              >
                Disconnect anyway
              </Button>
            </div>
          </div>
        ) : confirm ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <p>
              Disconnect this number? {support ? 'Owners' : 'Customers'} texting it will no longer
              reach us, and it is released at SignalWire.
            </p>
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={release.isPending}
                onClick={() => release.mutate({ id: n.id }, { onSettled: () => setConfirm(false) })}
              >
                {release.isPending ? 'Disconnecting…' : 'Disconnect'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              className="gap-1.5 text-muted-foreground hover:text-destructive"
              onClick={() => setConfirm(true)}
            >
              <Unplug size={14} /> Disconnect
            </Button>
          </div>
        )}
        {release.isError && !locked && (
          <p className="text-xs text-destructive">
            {release.error instanceof Error ? release.error.message : 'Failed to disconnect'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
