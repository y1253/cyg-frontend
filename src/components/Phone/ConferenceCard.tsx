import { Loader2, Pause, Play, ArrowLeftRight, UserMinus, Users } from 'lucide-react';
import { type ConferenceStatus } from '@/api/phone';
import { canMerge, canSwap, partyRows } from '@/components/Phone/conference-parties';

/**
 * Who else is on the call, and what can be done to each of them.
 *
 * Scrolls (`min-h-0 overflow-y-auto`) like the dial pad, and for the same reason: with
 * several parties this can outgrow a short viewport, and Hang up sits below it.
 *
 * The `⇄` swap shortcut appears ONLY at exactly two present parties, where "swap" has an
 * unambiguous meaning. With three it would be a guess about which two, and the per-party
 * hold buttons already say it precisely. See `conference-parties.ts`.
 */
export function ConferenceCard({
  view,
  onHoldParty,
  onSwap,
  onMerge,
  onDrop,
}: {
  view: ConferenceStatus;
  onHoldParty: (partyId: string, held: boolean) => void;
  onSwap: () => void;
  onMerge: () => void;
  onDrop: (partyId: string) => void;
}) {
  const rows = partyRows(view);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t">
      <ul className="divide-y">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center gap-2 px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {row.label}
              </span>
              <span
                className={[
                  'flex items-center gap-1 text-xs',
                  row.state === 'held'
                    ? 'text-amber-700'
                    : row.state === 'gone'
                      ? 'text-muted-foreground/60'
                      : 'text-muted-foreground',
                ].join(' ')}
              >
                {row.state === 'ringing' && (
                  <Loader2 size={11} className="shrink-0 animate-spin" />
                )}
                {row.status}
              </span>
            </span>

            {canSwap(view) && !row.held && row.state === 'connected' && (
              <button
                onClick={onSwap}
                title="Talk to the other person instead"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ArrowLeftRight size={14} />
              </button>
            )}
            <button
              onClick={() => onHoldParty(row.id, !row.held)}
              disabled={!row.canHold}
              title={row.held ? `Bring ${row.label} back` : `Hold ${row.label}`}
              className={[
                'rounded-md p-1.5 disabled:cursor-not-allowed disabled:opacity-30',
                row.held
                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              ].join(' ')}
            >
              {row.held ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <button
              onClick={() => onDrop(row.id)}
              disabled={!row.canDrop}
              title={`Remove ${row.label} from the call`}
              className="rounded-md p-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <UserMinus size={14} />
            </button>
          </li>
        ))}
      </ul>

      {canMerge(view) && (
        <div className="border-t p-2">
          <button
            onClick={onMerge}
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 hover:bg-teal-100"
          >
            <Users size={14} />
            Merge everyone
          </button>
        </div>
      )}
    </div>
  );
}
