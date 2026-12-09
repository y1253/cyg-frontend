import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bug, Lightbulb, Video } from 'lucide-react';
import {
  FEATURE_STATUSES,
  FEATURE_TYPES,
  featureRequestVideoUrl,
  type FeatureRequest,
  type FeatureStatus,
  type FeatureType,
} from '@/api/featureRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { FEATURE_REQUESTS_KEY, useFeatureRequests, useUpdateFeatureRequest } from '@/hooks/useFeatureRequests';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '../customer-format';

const FEATURE_STATUS: Record<FeatureStatus, { label: string; className: string }> = {
  OPEN: { label: 'Submitted', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  VIEWED: { label: 'Viewed', className: 'border-sky-200 bg-sky-50 text-sky-700' },
  PLANNED: { label: 'Planned', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  DONE: { label: 'Complete', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  DECLINED: { label: 'Declined', className: 'border-slate-200 bg-slate-50 text-slate-600' },
};

const STATUS_ITEMS = Object.fromEntries(FEATURE_STATUSES.map((s) => [s, FEATURE_STATUS[s].label]));

/** 2026-12-09: a request is a bug report or a feature request. */
const FEATURE_TYPE: Record<FeatureType, { label: string; className: string }> = {
  BUG: { label: 'Bug', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  FEATURE: { label: 'Feature', className: 'border-violet-200 bg-violet-50 text-violet-700' },
};

const TYPE_ITEMS = Object.fromEntries(FEATURE_TYPES.map((t) => [t, FEATURE_TYPE[t].label]));

/** "Submitted Dec 9 · Viewed Dec 10 · Complete Dec 12" — each status's first date. */
function statusDates(r: FeatureRequest): string {
  return [
    ['Submitted', r.createdAt],
    ['Viewed', r.viewedAt],
    ['Planned', r.plannedAt],
    ['Complete', r.doneAt],
    ['Declined', r.declinedAt],
  ]
    .filter(([, at]) => at)
    .map(([label, at]) => `${label} ${fmtDateTime(at!)}`)
    .join(' · ');
}

/**
 * step12e: when a customer asks the customer site's AI for something the app cannot do yet,
 * it logs a feature request here (with the conversation it came from). Staff mark each one;
 * marking it Done tells the customer once, by text or email, and their "My requests" page
 * shows it as available.
 */
export function FeatureRequestsPanel() {
  const [filter, setFilter] = useState<FeatureStatus | null>(null);
  const [type, setType] = useState<FeatureType | null>(null);
  const { data = [], isLoading, isError } = useFeatureRequests(filter, type);
  return (
    <div className="flex flex-col gap-5">
      <Card className="border-indigo-100">
        <CardContent className="flex items-start gap-4 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Lightbulb size={20} />
          </span>
          <div className="text-sm">
            <p className="font-medium">How it works</p>
            <p className="text-muted-foreground">
              Bug reports and feature requests from customers: the AI saves what it cannot do yet, and customers send
              their own with the bug button — typed, or as a screen recording with their voice. They follow each one
              under "Building together" on cygfinance.com, with the date of every status. Set a status and a note —
              the customer sees both. Opening a video marks a submitted request Viewed; marking one Complete also
              texts or emails them.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {([null, ...FEATURE_TYPES] as const).map((t) => (
          <Button
            key={t ?? 'all-types'}
            size="sm"
            variant={type === t ? 'default' : 'outline'}
            onClick={() => setType(t)}
          >
            {t ? `${FEATURE_TYPE[t].label}s` : 'Bugs & features'}
          </Button>
        ))}
        <span className="mx-1 w-px self-stretch bg-border" />
        {([null, ...FEATURE_STATUSES] as const).map((s) => (
          <Button
            key={s ?? 'all'}
            size="sm"
            variant={filter === s ? 'default' : 'outline'}
            onClick={() => setFilter(s)}
          >
            {s ? FEATURE_STATUS[s].label : 'All'}
          </Button>
        ))}
      </div>

      {isError && <p className="text-sm text-destructive">Could not load the requests.</p>}
      {isLoading ? (
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
      ) : !data.length ? (
        <p className="rounded-xl border border-dashed border-indigo-200 bg-white/60 px-4 py-6 text-center text-sm text-muted-foreground">
          {filter || type ? 'No requests match.' : 'No customer has sent a request yet.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.map((r) => (
            <RequestRow key={r.id} request={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestRow({ request: r }: { request: FeatureRequest }) {
  const update = useUpdateFeatureRequest();
  const [status, setStatus] = useState<FeatureStatus>(r.status);
  const [kind, setKind] = useState<FeatureType>(r.type);
  const [note, setNote] = useState(r.staffNote ?? '');
  const dirty = status !== r.status || kind !== r.type || note.trim() !== (r.staffNote ?? '');
  const s = FEATURE_STATUS[r.status] ?? FEATURE_STATUS.OPEN;
  const t = FEATURE_TYPE[r.type] ?? FEATURE_TYPE.FEATURE;
  const recording = r.liveSession?.mode === 'RECORD';

  const save = () => update.mutate({ id: r.id, status, type: kind, staffNote: note });

  return (
    <li className="rounded-xl border bg-white px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={cn('gap-1 px-1.5 py-0 text-[11px]', t.className)}>
          {r.type === 'BUG' ? <Bug className="size-3" /> : <Lightbulb className="size-3" />}
          {t.label}
        </Badge>
        <Badge variant="outline" className={cn('px-1.5 py-0 text-[11px]', s.className)}>
          {s.label}
        </Badge>
        <span className="font-medium">{r.summary}</span>
        {recording && r.liveSession?.status === 'PROCESSING' && (
          <span className="text-xs text-muted-foreground">video processing…</span>
        )}
        {r.liveSession?.hasVideo && <WatchButton request={r} />}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
        <Link to={`/admin/customers/${r.customer.id}`} className="font-medium text-foreground hover:underline">
          {r.customer.name}
        </Link>
        <span>· {r.bookName ?? 'personal books'}</span>
        <span>· {recording ? 'screen recording' : r.channel.toLowerCase()}</span>
        {r.conversationId !== null && <span>· conversation #{r.conversationId}</span>}
        {r.updatedBy && <span>· last changed by {r.updatedBy}</span>}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{statusDates(r)}</p>
      <p className="mt-2 whitespace-pre-line text-muted-foreground">“{r.request}”</p>
      {r.liveSession?.summary && !recording && (
        <p className="mt-2 rounded-lg bg-indigo-50/60 px-3 py-2 text-xs text-indigo-950">
          <span className="font-medium">Live session summary: </span>
          {r.liveSession.summary}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
        <Select items={STATUS_ITEMS} value={status} onValueChange={(v) => v && setStatus(v as FeatureStatus)}>
          <SelectTrigger className="w-36 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FEATURE_STATUSES.map((v) => (
              <SelectItem key={v} value={v}>
                {FEATURE_STATUS[v].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select items={TYPE_ITEMS} value={kind} onValueChange={(v) => v && setKind(v as FeatureType)}>
          <SelectTrigger className="w-28 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FEATURE_TYPES.map((v) => (
              <SelectItem key={v} value={v}>
                {FEATURE_TYPE[v].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note to the customer (optional) — e.g. where to find it"
          rows={2}
          maxLength={2000}
          className="min-h-9 flex-1"
        />
        <Button onClick={save} disabled={!dirty || update.isPending} className="shrink-0">
          {update.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      {status === 'DONE' && r.status !== 'DONE' && (
        <p className="mt-1.5 text-xs text-emerald-700">
          {r.type === 'BUG'
            ? 'The customer will be told it is fixed once you save.'
            : 'The customer will be told it is available once you save.'}
        </p>
      )}
      {update.isError && <p className="mt-1.5 text-xs text-destructive">{update.error.message}</p>}
      {r.status === 'DONE' && (
        <p className={cn('mt-1.5 text-xs', r.notifyError ? 'text-destructive' : 'text-muted-foreground')}>
          {r.notifyError
            ? `Could not tell the customer: ${r.notifyError}`
            : r.notifiedAt
              ? `Customer told ${fmtDateTime(r.notifiedAt)}.`
              : 'Telling the customer…'}
        </p>
      )}
    </li>
  );
}

const minutes = (sec: number | null) => (sec === null ? '' : `${Math.max(1, Math.round(sec / 60))} min`);

/**
 * 2026-12-08: the live assistance session this request came out of — the customer's shared
 * tab, mouse and both voices, saved as one video by the customer API. Streamed from R2 with
 * Range, so it seeks.
 */
function WatchButton({ request: r }: { request: FeatureRequest }) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const live = r.liveSession!;
  // Opening the video marks a submitted request Viewed on the server — show it.
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next && r.status === 'OPEN') void queryClient.invalidateQueries({ queryKey: FEATURE_REQUESTS_KEY });
  };
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)} className="ml-auto h-7 gap-1.5">
        <Video className="size-3.5" /> Watch {minutes(live.durationSec)}
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{r.summary}</DialogTitle>
            <DialogDescription>
              {live.mode === 'RECORD' ? 'Screen recording by' : 'Live session with'} {r.customer.name} ·{' '}
              {fmtDateTime(live.startedAt)}
              {live.durationSec !== null && ` · ${minutes(live.durationSec)}`}
              {live.mode === 'RECORD'
                ? ' · their voice, no AI'
                : live.voiceChannel === 'PHONE'
                  ? ' · voice by phone'
                  : ' · voice in the browser'}
            </DialogDescription>
          </DialogHeader>
          {open && token && (
            <video
              controls
              autoPlay
              preload="metadata"
              src={featureRequestVideoUrl(token, r.id)}
              className="max-h-[70vh] w-full rounded-lg bg-black"
            />
          )}
          {live.summary && <p className="text-sm text-muted-foreground">{live.summary}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
