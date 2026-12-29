import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lightbulb, ListOrdered } from 'lucide-react';
import { FEATURE_STATUSES, FEATURE_TYPES, type FeatureStatus, type FeatureType } from '@/api/featureRequests';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/SearchInput';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useInfiniteSentinel } from '@/hooks/common/useInfiniteSentinel';
import { useFeatureRequest } from '@/hooks/feature-requests/useFeatureRequest';
import { useFeatureRequests } from '@/hooks/feature-requests/useFeatureRequests';
import { FEATURE_STATUS, FEATURE_TYPE } from './request-labels';
import { RequestQueuePanel } from './RequestQueuePanel';
import { RequestRow } from './RequestRow';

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
  // 2026-12-29: the list loads 20 at a time as it scrolls, so a search by place in the queue
  // goes to the server (digits only; empty = every request).
  const [search, setSearch] = useState('');
  const queueSearch = Number(useDebounced(search, 300)) || null;
  const pages = useFeatureRequests(filter, type, 'queue', queueSearch);
  const { isLoading, isError } = pages;
  const data = pages.data?.pages.flatMap((p) => p.items) ?? [];
  const sentinel = useInfiniteSentinel<HTMLDivElement>(pages);
  // step11 (2026-12-28): the reply message links `?request=<id>&chat=<linkId>`.
  const [params] = useSearchParams();
  const focusRequest = Number(params.get('request')) || null;
  const focusChat = Number(params.get('chat')) || null;
  // A linked request not on a loaded page is read by itself and shown on top.
  const focusLoaded = focusRequest !== null && data.some((r) => r.id === focusRequest);
  const single = useFeatureRequest(
    view === 'list' && focusRequest !== null && !isLoading && !focusLoaded ? focusRequest : null,
  );
  const extra = !focusLoaded && single.data && single.data.id === focusRequest ? single.data : null;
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
              oldest); drag one in the Queue to put it where you want. Every status change texts or emails each customer
              who asked. Write to all of them with "Message everyone who asked", or open "Chat privately" beside one
              person — they can reply from the link in any update, and only the team sees their replies.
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

          <div className="max-w-xs">
            <SearchInput
              value={search}
              onChange={(v) => setSearch(v.replace(/\D/g, ''))}
              placeholder="Place in queue, e.g. 12"
            />
          </div>

          {isError && <p className="text-sm text-destructive">Could not load the requests.</p>}
          {extra && (
            <ul className="flex flex-col gap-2">
              <RequestRow request={extra} focused focusChat={focusChat} />
            </ul>
          )}
          {isLoading ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          ) : !data.length ? (
            <p className="rounded-xl border border-dashed border-indigo-200 bg-white/60 px-4 py-6 text-center text-sm text-muted-foreground">
              {queueSearch
                ? `No request is at place #${queueSearch} in the queue${filter || type ? ' with these filters' : ''}.`
                : filter || type
                  ? 'No requests match.'
                  : 'No customer has sent a request yet.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.map((r) => (
                <RequestRow
                  key={r.id}
                  request={r}
                  focused={r.id === focusRequest}
                  focusChat={r.id === focusRequest ? focusChat : null}
                />
              ))}
            </ul>
          )}
          {/* 2026-12-29: the next page loads as this nears the screen. */}
          <div ref={sentinel} className="h-px" />
          {pages.isFetchingNextPage && (
            <div className="h-16 animate-pulse rounded-xl bg-muted" aria-label="Loading more requests" />
          )}
        </>
      )}
    </div>
  );
}
