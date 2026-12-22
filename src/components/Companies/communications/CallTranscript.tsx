import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

/**
 * What was actually said, verbatim.
 *
 * ── WHY IT IS COLLAPSED ────────────────────────────────────────────────────────
 * A transcript is the raw material the summary was made from, and it is long — several
 * screens for a ten-minute call. Open by default it would bury the recording player and
 * the summary that most readers came for, every time, to serve the minority of calls
 * where somebody needs to check exactly what was said. Collapsed, it is one click away
 * and costs nothing on the rest.
 *
 * `max-h` with its own scroll, so a long transcript cannot stretch the detail pane past
 * the viewport and push the player off screen.
 */
export function CallTranscript({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-teal-200/70 pt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
      >
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        {open ? 'Hide transcript' : 'Show transcript'}
      </button>
      {open && (
        <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded border border-teal-200/70 bg-white/70 p-2 text-xs leading-relaxed text-foreground">
          {text}
        </p>
      )}
    </div>
  );
}
