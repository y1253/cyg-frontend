import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useBrowserSessions } from '@/hooks/agents/useBrowserSessions';
import { SessionActions } from './SessionActions';

function when(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function duration(from: string, to: string | null) {
  const ms = (to ? new Date(to).getTime() : Date.now()) - new Date(from).getTime();
  const min = Math.floor(ms / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  return min ? `${min}m ${sec}s` : `${sec}s`;
}

export function SessionHistory({ companyId, agentId }: { companyId: number; agentId: number }) {
  const sessions = useBrowserSessions(companyId, agentId);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Past sessions on the browser</p>
      {sessions.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : sessions.isError ? (
        <p className="text-sm text-destructive">{(sessions.error as Error).message}</p>
      ) : !sessions.data?.length ? (
        <p className="text-sm text-muted-foreground">It has not used its browser yet.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {sessions.data.map((s) => (
            <li key={s.id} className="rounded-md border">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm"
                onClick={() => setOpen(open === s.id ? null : s.id)}
              >
                {open === s.id ? (
                  <ChevronDown className="size-4 shrink-0" />
                ) : (
                  <ChevronRight className="size-4 shrink-0" />
                )}
                <span className="flex-1">{when(s.startedAt)}</span>
                {s.tab && (
                  <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                    {s.tab}
                  </Badge>
                )}
                {s.finishedAt ? (
                  <span className="text-xs text-muted-foreground">
                    {duration(s.startedAt, s.finishedAt)}
                  </span>
                ) : (
                  <Badge className="bg-emerald-100 text-emerald-800">On now</Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {s.actionCount} step{s.actionCount === 1 ? '' : 's'}
                </span>
              </button>
              {open === s.id && (
                <SessionActions companyId={companyId} agentId={agentId} sessionId={s.id} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
