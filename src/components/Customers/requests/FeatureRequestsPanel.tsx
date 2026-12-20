import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bug, ChevronDown, ChevronRight, Lightbulb, ListOrdered, MessageSquare, Paperclip, Trash2, Users, Video } from 'lucide-react';
import {
  FEATURE_STATUSES,
  FEATURE_TYPES,
  requestFileUrl,
  requestVideoUrl,
  sessionVideoUrl,
  type FeatureRequest,
  type FeatureRequestVideo,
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
import {
  FEATURE_REQUESTS_KEY,
  useFeatureRequests,
  useRequestComment,
  useUpdateFeatureRequest,
} from '@/hooks/useFeatureRequests';
import { cn } from '@/lib/utils';
import { formatBytes } from '@/components/Companies/message-utils';
import { fmtDateTime } from '../customer-format';
import { FEATURE_STATUS, FEATURE_TYPE, STATUS_ITEMS, TYPE_ITEMS } from './request-labels';
import { RequestQueuePanel } from './RequestQueuePanel';

/** 2026-12-13: how a customer chose to hear about one request (Building together). */
const CONTACT_LABEL: Record<string, string> = { CALL: 'phone call', SMS: 'text', EMAIL: 'email' };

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
 * 2026-12-13: who asked — a customer (their page) or a staff member (their user page, with a
 * Staff badge; staff report from the internal app's bug button).
 */
function AskerName({ asker }: { asker: FeatureRequest['customers'][number] }) {
  if (asker.customer)
    return (
      <Link to={`/admin/customers/${asker.customer.id}`} className="font-medium text-foreground hover:underline">
        {asker.customer.name}
      </Link>
    );
  if (!asker.user) return <span className="font-medium text-foreground">Someone</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Link to={`/admin/users/${asker.user.id}`} className="font-medium text-foreground hover:underline">
        {asker.user.name}
      </Link>
      <Badge variant="outline" className="border-teal-200 bg-teal-50 px-1 py-0 text-[10px] text-teal-700">
        Staff
      </Badge>
    </span>
  );
}

/** The name on a file / video: the customer's or the staff member's. */
const askerName = (a: { customer: { name: string } | null; user: { name: string } | null }) =>
  a.customer?.name ?? a.user?.name ?? 'Someone';

/** 75 → "1:15". */
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

type View = 'list' | 'queue';

/**
 * step12e: bug reports and feature requests from customers. step8 (2026-12-10): one request
 * is SHARED by everyone who asked (the AI links a new ask to the same open one), each person's
 * recording / live session gives it its own video piece, and open requests stand in a queue
 * an admin can reorder. Marking one Complete tells every person who asked.
 */
export function FeatureRequestsPanel() {
  const [view, setView] = useState<View>('list');
  const [filter, setFilter] = useState<FeatureStatus | null>(null);
  const [type, setType] = useState<FeatureType | null>(null);
  const { data = [], isLoading, isError } = useFeatureRequests(filter, type, 'queue');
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
              Bug reports and feature requests from customers — saved by the AI, typed, or recorded with the bug
              button. When several customers ask for the same thing it is ONE request with everyone on it, and each
              recording gives it its own video piece. Open requests wait in the queue (bugs first, most people,
              oldest); drag one in the Queue to put it where you want. Set a status and a note — every customer who
              asked sees both, and marking one Complete texts or emails each of them.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant={view === 'list' ? 'default' : 'outline'} onClick={() => setView('list')}>
          List
        </Button>
        <Button size="sm" variant={view === 'queue' ? 'default' : 'outline'} onClick={() => setView('queue')} className="gap-1.5">
          <ListOrdered className="size-3.5" /> Queue
        </Button>
      </div>

      {view === 'queue' ? (
        <RequestQueuePanel />
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}

function RequestRow({ request: r }: { request: FeatureRequest }) {
  const update = useUpdateFeatureRequest();
  const [status, setStatus] = useState<FeatureStatus>(r.status);
  const [kind, setKind] = useState<FeatureType>(r.type);
  const [note, setNote] = useState(r.staffNote ?? '');
  const [showPeople, setShowPeople] = useState(false);
  const dirty = status !== r.status || kind !== r.type || note.trim() !== (r.staffNote ?? '');
  const s = FEATURE_STATUS[r.status] ?? FEATURE_STATUS.OPEN;
  const t = FEATURE_TYPE[r.type] ?? FEATURE_TYPE.FEATURE;
  const first = r.customers[0];
  const processing = r.videos.some((v) => v.status === 'PROCESSING');
  // 2026-12-12: every status past Submitted is messaged — told = told about the CURRENT one.
  // Staff are never messaged (they see it on Building together), so they are not counted.
  const told = r.customers.filter((c) => c.customer && c.notifiedStatus === r.status && !c.notifyError).length;
  const failed = r.customers.filter((c) => c.customer && c.notifyError);
  const customersOn = r.customers.filter((c) => c.customer).length;

  const save = () => update.mutate({ id: r.id, status, type: kind, staffNote: note });

  return (
    <li className="rounded-xl border bg-white px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {r.queue && (
          <span
            className="font-semibold tabular-nums text-indigo-700"
            title={r.queue.pinned ? 'Place in the queue (pinned by an admin)' : 'Place in the queue'}
          >
            #{r.queue.position}
          </span>
        )}
        <Badge variant="outline" className={cn('gap-1 px-1.5 py-0 text-[11px]', t.className)}>
          {r.type === 'BUG' ? <Bug className="size-3" /> : <Lightbulb className="size-3" />}
          {t.label}
        </Badge>
        <Badge variant="outline" className={cn('px-1.5 py-0 text-[11px]', s.className)}>
          {s.label}
        </Badge>
        <span className="font-medium">{r.summary}</span>
        <Badge variant="outline" className="gap-1 border-indigo-200 bg-indigo-50 px-1.5 py-0 text-[11px] text-indigo-700">
          <Users className="size-3" />
          {r.people} {r.people === 1 ? 'person' : 'people'}
        </Badge>
        {processing && <span className="text-xs text-muted-foreground">video processing…</span>}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
        {first && (
          <>
            <span>First asked by</span>
            <AskerName asker={first} />
          </>
        )}
        {r.queue === null && <span>· not in the queue</span>}
        {r.updatedBy && <span>· last changed by {r.updatedBy}</span>}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{statusDates(r)}</p>
      <p className="mt-2 whitespace-pre-line text-muted-foreground">“{r.request}”</p>

      {r.videos.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.videos.map((v) => (
            <WatchButton key={v.id} request={r} video={v} />
          ))}
        </div>
      )}

      <RequestFiles request={r} />

      <button
        type="button"
        onClick={() => setShowPeople((v) => !v)}
        className="mt-2 flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
      >
        {showPeople ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        People who asked ({r.people})
      </button>
      {showPeople && (
        <ul className="mt-1.5 flex flex-col gap-1.5 border-l-2 border-indigo-100 pl-3">
          {r.customers.map((c) => (
            <li key={c.id} className="text-xs">
              <div className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
                <AskerName asker={c} />
                {c.customer && <span>· {c.bookName ?? 'no book'}</span>}
                <span>· {c.channel === 'RECORD' ? 'screen recording' : c.channel.toLowerCase()}</span>
                {c.conversationId !== null && <span>· conversation #{c.conversationId}</span>}
                <span>· {fmtDateTime(c.createdAt)}</span>
                {!c.customer && <span>· sees it on Building together</span>}
                {c.customer && r.status !== 'DONE' && r.status !== 'DECLINED' && (
                  <span>· updates by {c.contactMethod ? CONTACT_LABEL[c.contactMethod] ?? c.contactMethod : 'their default'}</span>
                )}
                {r.status !== 'OPEN' && c.customer && (
                  <span className={c.notifyError ? 'text-destructive' : undefined}>
                    ·{' '}
                    {c.notifyError
                      ? `not told: ${c.notifyError}`
                      : c.notifiedStatus === r.status && c.notifiedAt
                        ? `told ${fmtDateTime(c.notifiedAt)}`
                        : 'telling…'}
                  </span>
                )}
              </div>
              {c.request !== r.request && (
                <p className="mt-0.5 whitespace-pre-line text-muted-foreground">“{c.request}”</p>
              )}
              {c.attachments.length > 0 && (
                <p className="mt-0.5 text-muted-foreground">
                  {c.attachments.length} {c.attachments.length === 1 ? 'file' : 'files'}:{' '}
                  {c.attachments.map((a) => a.filename).join(', ')}
                </p>
              )}
            </li>
          ))}
        </ul>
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
          placeholder="Note to the customers (optional) — e.g. where to find it"
          rows={2}
          maxLength={2000}
          className="min-h-9 flex-1"
        />
        <Button onClick={save} disabled={!dirty || update.isPending} className="shrink-0">
          {update.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      {status !== r.status && status !== 'OPEN' && customersOn > 0 && (
        <p className="mt-1.5 text-xs text-emerald-700">
          {customersOn === 1 ? 'The customer' : `All ${customersOn} customers`} will be told it is{' '}
          {status === 'DONE'
            ? r.type === 'BUG'
              ? 'fixed'
              : 'available'
            : (FEATURE_STATUS[status]?.label ?? status).toLowerCase()}{' '}
          once you save.
        </p>
      )}
      {(status === 'DONE' || status === 'DECLINED') && r.queue && (
        <p className="mt-1 text-xs text-muted-foreground">Saving takes it out of the queue.</p>
      )}
      {update.isError && <p className="mt-1.5 text-xs text-destructive">{update.error.message}</p>}
      <RequestComments request={r} />
      {r.status !== 'OPEN' && customersOn > 0 && (
        <p className={cn('mt-1.5 text-xs', failed.length ? 'text-destructive' : 'text-muted-foreground')}>
          {told} of {customersOn} told
          {failed.length > 0 && ` · ${failed.length} could not be told (see People who asked)`}
        </p>
      )}
    </li>
  );
}

/**
 * step8 (2026-12-20, request #36): the team's comments on a request. Each new one is sent to
 * everyone who asked — customers by text / email, staff by an internal message — with a link
 * that opens the request.
 */
function RequestComments({ request: r }: { request: FeatureRequest }) {
  const { user } = useAuth();
  const comment = useRequestComment();
  const [text, setText] = useState('');
  const send = () => {
    const clean = text.trim();
    if (!clean) return;
    comment.mutate({ id: r.id, text: clean }, { onSuccess: () => setText('') });
  };
  return (
    <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/40 px-3 py-2">
      <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-800">
        <MessageSquare className="size-3.5" />
        Comments from the team{r.comments.length > 0 && ` (${r.comments.length})`}
      </p>
      {r.comments.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {r.comments.map((c) => (
            <li key={c.id} className="group flex items-start gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <span className="font-medium text-foreground">{c.author.name}</span>
                <span className="text-muted-foreground"> · {fmtDateTime(c.createdAt)}</span>
                <p className="whitespace-pre-line text-foreground">{c.text}</p>
              </div>
              {user?.id === c.author.id && (
                <button
                  type="button"
                  title="Remove this comment"
                  onClick={() => comment.mutate({ id: r.id, removeId: c.id })}
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment — everyone who asked is told, with a link to this request"
          rows={2}
          maxLength={4000}
          className="min-h-9 flex-1 bg-white"
        />
        <Button onClick={send} disabled={!text.trim() || comment.isPending} className="shrink-0">
          {comment.isPending ? 'Sending…' : 'Comment'}
        </Button>
      </div>
      {comment.isError && <p className="mt-1.5 text-xs text-destructive">{comment.error.message}</p>}
    </div>
  );
}

/**
 * One request's video piece — the part of a customer's recording / live session where they
 * asked for it (streamed from R2 with Range, so it seeks), with the whole recording beside it.
 */
function WatchButton({ request: r, video: v }: { request: FeatureRequest; video: FeatureRequestVideo }) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<'piece' | 'whole' | null>(null);
  const live = v.session;
  const span = v.endSec !== null ? `${clock(v.startSec)}–${clock(v.endSec)}` : '';
  // Opening a video marks a submitted request Viewed on the server — show it.
  const onOpenChange = (next: boolean) => {
    if (!next) {
      setOpen(null);
      if (r.status === 'OPEN') void queryClient.invalidateQueries({ queryKey: FEATURE_REQUESTS_KEY });
    }
  };
  if (!v.hasVideo)
    return (
      <span className="rounded-md border border-dashed px-2 py-1 text-xs text-muted-foreground">
        {v.customer || v.user ? askerName(v) : 'Video'}: {v.status === 'PROCESSING' ? 'processing…' : (v.error ?? 'no video')}
      </span>
    );
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen('piece')} className="h-7 gap-1.5">
        <Video className="size-3.5" /> {v.customer || v.user ? askerName(v) : 'Video'}
        {span && <span className="text-muted-foreground">· {span}</span>}
      </Button>
      <Dialog open={open !== null} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{r.summary}</DialogTitle>
            <DialogDescription>
              {live.mode === 'RECORD' ? 'Screen recording by' : 'Live session with'} {v.customer || v.user ? askerName(v) : 'a customer'} ·{' '}
              {fmtDateTime(live.startedAt)}
              {open === 'piece' && span && ` · the part ${span}`}
              {live.mode === 'RECORD'
                ? live.voiceChannel === 'PHONE'
                  ? ' · their voice by phone, no AI'
                  : ' · their voice, no AI'
                : live.voiceChannel === 'PHONE'
                  ? ' · voice by phone'
                  : ' · voice in the browser'}
            </DialogDescription>
          </DialogHeader>
          {open && token && (
            <video
              key={open}
              controls
              autoPlay
              preload="metadata"
              src={open === 'piece' ? requestVideoUrl(token, v.id) : sessionVideoUrl(token, live.id)}
              className="max-h-[70vh] w-full rounded-lg bg-black"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {live.hasVideo && (
              <Button size="sm" variant="outline" onClick={() => setOpen(open === 'piece' ? 'whole' : 'piece')}>
                {open === 'piece' ? 'Watch the whole recording' : 'Back to the part about this request'}
              </Button>
            )}
          </div>
          {live.summary && <p className="text-sm text-muted-foreground">{live.summary}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * 2026-12-13: the files customers attached to their ask (documents, pictures …), each opened in a
 * new tab. With several people on a request the chip says whose file it is.
 */
function RequestFiles({ request: r }: { request: FeatureRequest }) {
  const { token } = useAuth();
  const files = r.customers.flatMap((c) => c.attachments.map((a) => ({ ...a, from: askerName(c) })));
  if (!files.length || !token) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {files.map((f) => (
        <a
          key={f.id}
          href={requestFileUrl(token, f.id)}
          target="_blank"
          rel="noreferrer"
          title={`${f.filename} · ${formatBytes(f.sizeBytes)} · from ${f.from}`}
          className="inline-flex max-w-64 items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs hover:bg-slate-100"
        >
          <Paperclip className="size-3 shrink-0 text-muted-foreground" />
          <span className="truncate">{f.filename}</span>
          <span className="shrink-0 text-muted-foreground">{formatBytes(f.sizeBytes)}</span>
          {r.people > 1 && <span className="shrink-0 text-muted-foreground">· {f.from}</span>}
        </a>
      ))}
    </div>
  );
}
