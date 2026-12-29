import { useEffect, useRef, useState } from 'react';
import { Bug, ChevronDown, ChevronRight, Lightbulb, MessageCircle, Users } from 'lucide-react';
import { FEATURE_STATUSES, FEATURE_TYPES, type FeatureRequest, type FeatureStatus, type FeatureType } from '@/api/featureRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUpdateFeatureRequest } from '@/hooks/feature-requests/useUpdateFeatureRequest';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { AskerName } from './AskerName';
import { CONTACT_LABEL, statusDates } from './feature-request-utils';
import { FEATURE_STATUS, FEATURE_TYPE, STATUS_ITEMS, TYPE_ITEMS } from './request-labels';
import { RequestChatPanel } from './RequestChatPanel';
import { RequestComments } from './RequestComments';
import { RequestFiles } from './RequestFiles';
import { WatchButton } from './WatchButton';

interface RequestRowProps {
  request: FeatureRequest;
  /** step11 (2026-12-28): `?request=<id>&chat=<linkId>` — open that asker's chat and scroll to it. */
  focusChat?: number | null;
  /** `?request=<id>` alone — scroll to this request. */
  focused?: boolean;
}

export function RequestRow({ request: r, focusChat = null, focused = false }: RequestRowProps) {
  const update = useUpdateFeatureRequest();
  const [status, setStatus] = useState<FeatureStatus>(r.status);
  const [kind, setKind] = useState<FeatureType>(r.type);
  const [showPeople, setShowPeople] = useState(focusChat !== null);
  // step11 (2026-12-28): the askers whose private chat is open.
  const [chats, setChats] = useState<number[]>(focusChat !== null ? [focusChat] : []);
  const rowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (focused && focusChat === null) rowRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [focused, focusChat]);
  const toggleChat = (id: number) => setChats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const dirty = status !== r.status || kind !== r.type;
  const s = FEATURE_STATUS[r.status] ?? FEATURE_STATUS.OPEN;
  const t = FEATURE_TYPE[r.type] ?? FEATURE_TYPE.FEATURE;
  const first = r.customers[0];
  const processing = r.videos.some((v) => v.status === 'PROCESSING');
  // 2026-12-12: every status past Submitted is messaged — told = told about the CURRENT one.
  // Staff are never messaged (they see it on Building together), so they are not counted.
  const told = r.customers.filter((c) => c.customer && c.notifiedStatus === r.status && !c.notifyError).length;
  const failed = r.customers.filter((c) => c.customer && c.notifyError);
  const customersOn = r.customers.filter((c) => c.customer).length;

  const save = () => update.mutate({ id: r.id, status, type: kind });

  return (
    <li ref={rowRef} className={cn('rounded-xl border bg-white px-4 py-3 text-sm', focused && 'ring-2 ring-indigo-300')}>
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
        {r.unreadChats > 0 && (
          <Badge className="gap-1 bg-teal-600 px-1.5 py-0 text-[11px] text-white">
            <MessageCircle className="size-3" />
            {r.unreadChats} new {r.unreadChats === 1 ? 'reply' : 'replies'}
          </Badge>
        )}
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
        People who asked ({r.people}) — chat with each privately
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
              <button
                type="button"
                onClick={() => toggleChat(c.id)}
                className="mt-1 inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 hover:bg-teal-100"
              >
                <MessageCircle className="size-3" />
                {chats.includes(c.id) ? 'Hide chat' : 'Chat privately'}
                {c.chat.count > 0 && <span className="text-teal-700/70">({c.chat.count})</span>}
                {c.chat.unread > 0 && (
                  <span className="rounded-full bg-teal-600 px-1.5 text-[10px] text-white">{c.chat.unread} new</span>
                )}
              </button>
              {chats.includes(c.id) && (
                <RequestChatPanel
                  linkId={c.id}
                  askerName={c.customer?.name ?? c.user?.name ?? 'them'}
                  isCustomer={!!c.customer}
                  focus={focusChat === c.id}
                />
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
      {r.staffNote && (
        <p className="mt-1.5 text-xs text-muted-foreground">
          Old note to the customers: <span className="whitespace-pre-line text-foreground">{r.staffNote}</span>
        </p>
      )}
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
