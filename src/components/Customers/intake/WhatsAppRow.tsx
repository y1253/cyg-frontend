import { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import type { IntakeNumber, NumberLine } from '@/api/intakeNumbers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDisableIntakeWhatsApp } from '@/hooks/intake/useDisableIntakeWhatsApp';
import { useEnableIntakeWhatsApp } from '@/hooks/intake/useEnableIntakeWhatsApp';

interface WhatsAppRowProps {
  n: IntakeNumber;
  line: NumberLine;
}

/**
 * WhatsApp on this receipt number, on top of texting. Setup runs on the server — the number
 * is added to the firm's WhatsApp account and Meta's code is read off it (a text, or a call
 * when Meta cannot text a VoIP number) — so this only shows where it is and offers a retry.
 */
export function WhatsAppRow({ n, line }: WhatsAppRowProps) {
  const enable = useEnableIntakeWhatsApp(line);
  const disable = useDisableIntakeWhatsApp(line);
  const who = line === 'support' ? 'owners' : 'customers';
  const [confirmOff, setConfirmOff] = useState(false);
  const status = n.whatsappStatus;
  const error = enable.error ?? disable.error;

  return (
    <div className="rounded-md border border-emerald-100 bg-emerald-50/40 p-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <MessageCircle size={15} className="text-emerald-700" />
        <span className="font-medium text-emerald-900">WhatsApp</span>
        {status === 'CONNECTED' ? (
          <Badge variant="outline" className="border-emerald-300 text-emerald-700">
            Active — {who} can text or WhatsApp
          </Badge>
        ) : status === 'PENDING_CODE' ? (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Loader2 size={12} className="animate-spin" />
            Waiting for Meta's code ({n.whatsappCodeMethod === 'VOICE' ? 'by phone call' : 'by text'})…
          </span>
        ) : status === 'VERIFYING' ? (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Loader2 size={12} className="animate-spin" /> Verifying…
          </span>
        ) : status === 'FAILED' ? (
          <span className="text-destructive">Setup failed</span>
        ) : (
          <span className="text-muted-foreground">Off — texts only</span>
        )}
        <span className="ml-auto flex gap-2">
          {(status === null || status === 'FAILED') && (
            <Button
              size="sm"
              className="h-7 bg-emerald-600 text-white hover:bg-emerald-700"
              disabled={enable.isPending}
              onClick={() => enable.mutate(n.id)}
            >
              {enable.isPending ? 'Starting…' : status === 'FAILED' ? 'Try again' : 'Enable WhatsApp'}
            </Button>
          )}
          {status !== null && !confirmOff && (
            <Button size="sm" variant="ghost" className="h-7 text-muted-foreground" onClick={() => setConfirmOff(true)}>
              Turn off
            </Button>
          )}
        </span>
      </div>
      {status === 'FAILED' && n.whatsappError && <p className="mt-2 text-destructive">{n.whatsappError}</p>}
      {confirmOff && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-muted-foreground">Turn WhatsApp off? {who === 'owners' ? 'Owners' : 'Customers'} can still text this number.</span>
          <Button size="sm" variant="outline" className="h-7" onClick={() => setConfirmOff(false)}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-7"
            disabled={disable.isPending}
            onClick={() => disable.mutate(n.id, { onSettled: () => setConfirmOff(false) })}
          >
            {disable.isPending ? 'Turning off…' : 'Turn off'}
          </Button>
        </div>
      )}
      {error && <p className="mt-2 text-destructive">{error instanceof Error ? error.message : 'Something went wrong'}</p>}
      <p className="mt-2 text-muted-foreground">WhatsApp shows the firm name (CygFinance) to {who}.</p>
    </div>
  );
}
