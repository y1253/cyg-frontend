import { useState } from 'react';
import { Bug, CheckCircle2, Lightbulb, ListOrdered, Loader2, MessageSquare, Trash2, Users, Video } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import type { StaffRequest } from '@/api/staffRequests';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DeleteDialog } from './DeleteDialog';
import { RequestCardFiles } from './RequestCardFiles';
import { StaffRequestChat } from './StaffRequestChat';
import { RequestProgress } from './RequestProgress';
import { WatchButton } from './WatchButton';

const TYPE_CLASS: Record<FeatureType, string> = {
  BUG: 'border-rose-200 bg-rose-50 text-rose-700',
  FEATURE: 'border-violet-200 bg-violet-50 text-violet-700',
};

interface RequestCardProps {
  request: StaffRequest;
  focused: boolean;
  /** step11 (2026-12-28): `&chat=1` in the link — open the chat with the team. */
  openChat?: boolean;
}

export function RequestCard({ request: r, focused, openChat = false }: RequestCardProps) {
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
      {!r.writing && <StaffRequestChat request={r} initiallyOpen={openChat} />}
      <DeleteDialog request={r} open={deleting} onOpenChange={setDeleting} />
    </li>
  );
}
