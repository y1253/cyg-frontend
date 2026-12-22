import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Mic, MicOff, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';

function elapsed(since: number): string {
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

interface RecordingOverlayProps {
  live: boolean;
  startedAt: number | null;
  muted: boolean;
  onMute: () => void;
  onStop: () => void;
  notice: string | null;
}

/** The red ring around the window while recording, the bar on top (time, mute, Stop), the notice after. */
export function RecordingOverlay({
  live,
  startedAt,
  muted,
  onMute,
  onStop,
  notice,
}: RecordingOverlayProps) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [live]);

  if (!live && !notice) return null;
  return createPortal(
    <div>
      {live && (
        <>
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0 z-[9998] rounded-[10px] border-4 border-red-500 shadow-[inset_0_0_24px_rgba(239,68,68,0.45)] motion-safe:animate-pulse"
          />
          <div className="fixed top-2 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 py-1.5 pr-1.5 pl-3.5 text-sm text-white shadow-xl ring-2 ring-red-500">
            <span className="size-2.5 rounded-full bg-red-500 motion-safe:animate-pulse" />
            <span className="hidden font-medium sm:inline">Recording your screen</span>
            {startedAt && <span className="tabular-nums text-white/70">{elapsed(startedAt)}</span>}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onMute}
              className="h-7 rounded-full px-2 text-white hover:bg-white/10 hover:text-white"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <MicOff className="size-4 text-red-300" /> : <Mic className="size-4" />}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onStop}
              className="h-7 gap-1 rounded-full bg-red-500 px-3 text-white hover:bg-red-600"
            >
              <Square className="size-3 fill-current" /> Stop
            </Button>
          </div>
        </>
      )}
      {!live && notice && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-xl"
        >
          <CheckCircle2 className="size-4 text-teal-300" /> {notice}
        </div>
      )}
    </div>,
    document.body,
  );
}
