import { Loader2, Megaphone } from 'lucide-react';
import type { CustomerVoice } from '@/api/customerVoice';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useUpdateCustomerVoice } from '@/hooks/intake/useUpdateCustomerVoice';
import { cn } from '@/lib/utils';

interface SalespersonCardProps {
  v: CustomerVoice;
}

/**
 * step12f: the AI salesperson. On = a phone with no account that texts, WhatsApps or calls a
 * receipt number gets a real conversation that tries to sign them up — only inside the thread
 * or call THEY started (it never calls or texts first). Sign-up stays the texted "Reply YES".
 * Off = the fixed sign-up offer. Its conversations are on the Prospects tab.
 */
export function SalespersonCard({ v }: SalespersonCardProps) {
  const save = useUpdateCustomerVoice();
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-4 py-5">
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-xl',
            v.salesEnabled ? 'bg-indigo-50 text-indigo-700' : 'bg-muted text-muted-foreground',
          )}
        >
          <Megaphone size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{v.salesEnabled ? 'The AI salesperson is on' : 'The AI salesperson is off'}</p>
          <p className="text-sm text-muted-foreground">
            {v.salesEnabled
              ? `Anyone without an account who texts or WhatsApps a receipt number gets a real conversation about CYG Finance and is offered to sign up${v.enabled ? ', and callers talk to it on the phone' : ' (turn the AI phone on for calls too)'}. It only answers — it never calls or texts anyone first.`
              : 'People without an account get the fixed "Reply YES to open an account" text.'}
          </p>
        </div>
        <Button
          variant={v.salesEnabled ? 'outline' : 'default'}
          disabled={save.isPending}
          onClick={() => save.mutate({ salesEnabled: !v.salesEnabled })}
        >
          {save.isPending && <Loader2 size={15} className="animate-spin" />}
          {v.salesEnabled ? 'Turn off' : 'Turn on'}
        </Button>
      </CardContent>
    </Card>
  );
}
