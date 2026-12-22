import { Building2, Pause } from 'lucide-react';
import type { CallRow } from '@/components/Phone/call-slots';

/**
 * The calls in hand, and the one asking to be let in.
 *
 * ── WHY TWO COMPONENTS AND NOT ONE LIST ────────────────────────────────────────
 * A waiting call and a parked call need different things from the agent. A parked call
 * has one action — go back to it — so its row IS the button. A waiting call has three
 * (answer, hang up and answer, send to voicemail), which is a decision, and burying a
 * decision in a list row is how it gets missed while somebody is ringing.
 *
 * Both are `shrink-0` with a FIXED max height, never `flex-1`: the card permits exactly
 * one `min-h-0 flex-1 overflow-y-auto` child, and Hang up lives below them.
 */

const STATE_DOT: Record<CallRow['state'], string> = {
  active: 'bg-green-500',
  held: 'bg-amber-500',
  ringing: 'bg-teal-500',
  transferring: 'bg-muted-foreground',
};

/**
 * Every answered call, with the current one highlighted. Click a row to go to it.
 *
 * Switching parks whoever the agent is on, so the row is the whole control — there is
 * deliberately no per-row Resume button beside it. One action per row, no ambiguity about
 * which call a click applies to.
 */
export function CallSwitcher({
  rows,
  maxHeightClass,
  onSwitch,
}: {
  rows: CallRow[];
  maxHeightClass: string;
  onSwitch: (callId: string) => void;
}) {
  return (
    <div
      className={`shrink-0 overflow-y-auto overscroll-contain border-t ${maxHeightClass}`}
    >
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              disabled={row.isActive}
              onClick={() => onSwitch(row.id)}
              className={[
                'flex w-full items-center gap-2 px-3 py-2 text-left',
                row.isActive
                  ? 'cursor-default bg-muted/60'
                  : 'hover:bg-muted/40',
              ].join(' ')}
            >
              <span
                className={`size-2 shrink-0 rounded-full ${STATE_DOT[row.state]}`}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 truncate text-xs font-semibold">
                  <Building2 size={11} className="shrink-0 text-muted-foreground" />
                  <span className="truncate">{row.company}</span>
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                  {row.party} · {row.status}
                </span>
              </span>
              {row.state === 'held' && (
                <Pause size={13} className="shrink-0 text-amber-600" />
              )}
              {row.isActive && (
                <span className="shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  On
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
