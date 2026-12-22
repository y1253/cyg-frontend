import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Video } from 'lucide-react';
import { requestVideoUrl, sessionVideoUrl, type FeatureRequest, type FeatureRequestVideo } from '@/api/featureRequests';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { FEATURE_REQUESTS_KEY } from '@/hooks/feature-requests/featureRequests';
import { fmtDateTime } from '@/components/Customers/customer-format';
import { askerName, clock } from './feature-request-utils';

interface WatchButtonProps {
  request: FeatureRequest;
  video: FeatureRequestVideo;
}

/**
 * One request's video piece — the part of a customer's recording / live session where they
 * asked for it (streamed from R2 with Range, so it seeks), with the whole recording beside it.
 */
export function WatchButton({ request: r, video: v }: WatchButtonProps) {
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
