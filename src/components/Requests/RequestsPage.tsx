import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bug, CheckCircle2, Lightbulb, ListOrdered, Loader2, MessageSquare, Plus, Trash2, Users, Video } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import { INCOMPLETE, staffRequestVideoUrl, type StaffRequest, type StaffRequestVideo } from '@/api/staffRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useDeleteStaffRequest, useStaffRequests } from '@/hooks/useStaffRequests';
import { cn } from '@/lib/utils';
import { ReportDialog } from './ReportDialog';
import { RequestCardFiles } from './RequestFiles';
import { RequestProgress } from './RequestProgress';

const TYPE_CLASS: Record<FeatureType, string> = {
  BUG: 'border-rose-200 bg-rose-50 text-rose-700',
  FEATURE: 'border-violet-200 bg-violet-50 text-violet-700',
};

type Filter = 'all' | 'bugs' | 'features' | 'open';

const FILTERS: Record<Filter, { label: string; test: (r: StaffRequest) => boolean }> = {
  all: { label: 'All', test: () => true },
  bugs: { label: 'Bugs', test: (r) => r.type === 'BUG' },
  features: { label: 'Features', test: (r) => r.type === 'FEATURE' },
  open: { label: 'Not complete', test: (r) => INCOMPLETE.includes(r.status) },
};

/**
 * 2026-12-13: "Building together" for staff — the bugs and suggestions this person reported
 * from the bug button, with where each stands (Submitted → Viewed → Complete), its place in
 * line, how many people asked (customers included — one shared pool), their own recordings
 * and files, and the team's note. Staff are never texted or emailed about a change: this
 * page is where they see it (a realtime push refreshes it).
 */
export function RequestsPage() {
  const requests = useStaffRequests();
  const all = requests.data ?? [];
  const [filter, setFilter] = useState<Filter>('all');
  const list = all.filter(FILTERS[filter].test);
  const [asking, setAsking] = useState<FeatureType | null>(null);
  // step8 (2026-12-20, request #36): `?request=<id>` (the link in every update message) opens
  // that request — scrolled to and ringed.
  const [params] = useSearchParams();
  const focusId = Number(params.get('request')) || null;
  const focusShown = focusId !== null && list.some((r) => r.id === focusId);
  useEffect(() => {
    if (!focusShown) return;
    document.getElementById(`request-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusId, focusShown]);

  const newButton = (
    <Button onClick={() => setAsking('FEATURE')}>
      <Plus className="size-4" />
      New request
    </Button>
  );

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Building together</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Report a bug or suggest something new — typed, or by recording your screen. Follow each one here.
          </p>
        </div>
        {newButton}
      </div>

      {requests.error ? (
        <p className="text-sm text-destructive">{requests.error.message}</p>
      ) : requests.isPending ? (
        <div className="space-y-2">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : !all.length ? (
        <div className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-black/5">
          <Lightbulb className="mx-auto size-8 text-primary" />
          <p className="mt-3 font-medium">No requests yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Found a bug, or wish the app did something it doesn’t? Use the bug button in the corner — or start
            one here — and follow it on this page.
          </p>
          <div className="mt-5">{newButton}</div>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(Object.keys(FILTERS) as Filter[]).map((f) => (
              <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>
                {FILTERS[f].label}
                <span className="tabular-nums opacity-70">{all.filter(FILTERS[f].test).length}</span>
              </Button>
            ))}
          </div>
          {!list.length ? (
            <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              No requests match.
            </p>
          ) : (
            // Room at the end: the bug button floats over the corner.
            <ul className="flex flex-col gap-3 pb-20">
              {list.map((r) => (
                <RequestCard key={r.id} request={r} focused={r.id === focusId} />
              ))}
            </ul>
          )}
        </>
      )}

      <ReportDialog open={asking !== null} onOpenChange={(o) => !o && setAsking(null)} type={asking ?? 'FEATURE'} />
    </div>
  );
}

function RequestCard({ request: r, focused }: { request: StaffRequest; focused: boolean }) {
  const type: FeatureType = r.type === 'BUG' ? 'BUG' : 'FEATURE';
  const done = r.status === 'DONE';
  const [deleting, setDeleting] = useState(false);
  const videos = r.videos.filter((v) => v.status !== 'FAILED');
  return (
    <li
      id={`request-${r.id}`}
      className={cn(
        'scroll-mt-4 rounded-2xl bg-white px-5 py-4 ring-1 ring-black/5',
        done && 'ring-emerald-200',
        focused && 'ring-2 ring-primary',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {done && <CheckCircle2 className="size-4 text-emerald-600" />}
        {r.writing ? (
          <Badge variant="outline" className="gap-1 border-slate-200 bg-slate-50 text-slate-700">
            <Video className="size-3" />
            Screen recording
          </Badge>
        ) : (
          <Badge variant="outline" className={cn('gap-1', TYPE_CLASS[type])}>
            {type === 'BUG' ? <Bug className="size-3" /> : <Lightbulb className="size-3" />}
            {type === 'BUG' ? 'Bug' : 'Feature'}
          </Badge>
        )}
        {!r.writing && <p className="font-medium">{r.summary}</p>}
        {!r.writing && (
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setDeleting(true)}
            title="Delete request"
            aria-label="Delete request"
            className="ml-auto text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
      {r.writing ? (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Writing up your request…
        </p>
      ) : (
        <p className="mt-1.5 text-sm whitespace-pre-line text-muted-foreground">“{r.request}”</p>
      )}
      {!r.writing && <RequestProgress request={r} />}
      {!r.writing && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {r.queuePosition !== null && (
            <span
              title="Bugs first, then the most-asked features. It moves up as the ones ahead are finished."
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary"
            >
              <ListOrdered className="size-3" />
              Line #{r.queuePosition} of {r.queueTotal}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Users className="size-3" />
            {r.people === 1 ? 'Only you asked for this so far' : `${r.people} people asked for this`}
          </span>
          {videos.length > 0 && (
            <span className="ml-auto flex flex-wrap gap-1.5">
              {videos.map((v, i) => (
                <WatchButton key={v.id} request={r} video={v} n={videos.length > 1 ? i + 1 : null} />
              ))}
            </span>
          )}
        </div>
      )}
      {!r.writing && <RequestCardFiles request={r} />}
      {r.staffNote && (
        <p className="mt-2 rounded-lg bg-primary/5 px-3 py-2 text-sm">
          <span className="font-medium">From the team: </span>
          {r.staffNote}
        </p>
      )}
      {r.comments.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1.5 rounded-lg bg-primary/5 px-3 py-2 text-sm">
          <li className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <MessageSquare className="size-3.5" />
            Comments from the team
          </li>
          {r.comments.map((c) => (
            <li key={c.id}>
              <span className="text-xs text-muted-foreground">
                {c.author} · {new Date(c.createdAt).toLocaleString()}
              </span>
              <p className="whitespace-pre-line">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <DeleteDialog request={r} open={deleting} onOpenChange={setDeleting} />
    </li>
  );
}

/** One of their own recordings of it, streamed with seeking. */
function WatchButton({ request: r, video, n }: { request: StaffRequest; video: StaffRequestVideo; n: number | null }) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);

  if (video.status === 'PROCESSING')
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Loader2 className="size-3 animate-spin" /> Video processing…
      </span>
    );

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)} disabled={!token} className="h-7 gap-1.5">
        <Video className="size-3.5" />
        {n === null ? 'Watch my recording' : `Recording ${n}`}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{r.summary}</DialogTitle>
            <DialogDescription>Your own recording of this request. Only you and the team can see it.</DialogDescription>
          </DialogHeader>
          {open && token && (
            <video
              controls
              autoPlay
              preload="metadata"
              src={staffRequestVideoUrl(token, video.id)}
              className="max-h-[70vh] w-full rounded-lg bg-black"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** "Delete this request?" — the whole request when only they asked, else only them from it. */
function DeleteDialog({
  request: r,
  open,
  onOpenChange,
}: {
  request: StaffRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const remove = useDeleteStaffRequest();
  const others = r.people - 1;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this request?</DialogTitle>
          <DialogDescription>
            {others > 0
              ? `${others} other ${others === 1 ? 'person' : 'people'} also asked for this. You will be removed from it — it stays open for them.`
              : 'Only you asked for this, so the request will be deleted for good.'}
          </DialogDescription>
        </DialogHeader>
        {remove.isError && <p className="text-sm text-destructive">{remove.error.message}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(r.id, { onSuccess: () => onOpenChange(false) })}
          >
            {remove.isPending && <Loader2 className="size-4 animate-spin" />}
            {others > 0 ? 'Remove me' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
