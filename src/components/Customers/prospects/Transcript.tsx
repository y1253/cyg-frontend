import { Link } from 'react-router-dom';
import { MessageSquareText, Phone } from 'lucide-react';
import type { Prospect } from '@/api/prospects';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useProspectMessages } from '@/hooks/intake/useProspectMessages';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { CHANNEL_LABEL } from './prospect-labels';

interface TranscriptProps {
  prospect: Prospect;
}

export function Transcript({ prospect: p }: TranscriptProps) {
  const { data = [], isLoading, isError } = useProspectMessages(p.id);
  return (
    <>
      <DialogHeader>
        <DialogTitle className="tabular-nums">{p.phone}</DialogTitle>
        <DialogDescription>
          First contact {fmtDateTime(p.createdAt)} by {(CHANNEL_LABEL[p.firstChannel] ?? p.firstChannel).toLowerCase()}
          {p.customer && (
            <>
              {' · signed up as '}
              <Link to={`/admin/customers/${p.customer.id}`} className="font-medium text-foreground hover:underline">
                {p.customer.name.trim() || `customer #${p.customer.id}`}
              </Link>
            </>
          )}
        </DialogDescription>
      </DialogHeader>
      <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1">
        {isLoading && <div className="h-16 animate-pulse rounded-md bg-muted" />}
        {isError && <p className="text-sm text-destructive">Could not load the conversation.</p>}
        {!isLoading && !data.length && <p className="text-sm text-muted-foreground">No messages.</p>}
        {data.map((m) => {
          const ai = m.role === 'ASSISTANT';
          return (
            <div key={m.id} className={cn('flex flex-col', ai ? 'items-end' : 'items-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-line',
                  ai ? 'bg-indigo-600 text-white' : 'bg-muted',
                )}
              >
                {m.text}
              </div>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                {m.channel === 'CALL' ? <Phone size={11} /> : <MessageSquareText size={11} />}
                {ai ? 'AI' : 'Them'} · {CHANNEL_LABEL[m.channel] ?? m.channel} · {fmtDateTime(m.createdAt)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
