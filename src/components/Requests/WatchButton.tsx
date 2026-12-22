import { useState } from 'react';
import { Loader2, Video } from 'lucide-react';
import { staffRequestVideoUrl, type StaffRequest, type StaffRequestVideo } from '@/api/staffRequests';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';

interface WatchButtonProps {
  request: StaffRequest;
  video: StaffRequestVideo;
  n: number | null;
}

/** One of their own recordings of it, streamed with seeking. */
export function WatchButton({ request: r, video, n }: WatchButtonProps) {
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
