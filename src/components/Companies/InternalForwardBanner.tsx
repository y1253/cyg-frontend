import { ChevronRight, Forward } from 'lucide-react';
import { formatForwardTime } from './message-utils';
import type { InternalForward } from '@/api/internalMessages';
import { InternalForwardPreview } from './InternalForwardPreview';

interface InternalForwardBannerProps {
  forwards: InternalForward[];
  /** The viewer — a forward they made reads "You forwarded". */
  selfId?: number;
  /** Which forwards have their preview open. */
  expandedForwardIds: Set<number>;
  onToggleForwardPreview: (messageId: number) => void;
}

/**
 * The teal "You forwarded this message" block, shown on a message that has been
 * forwarded on. Only forwards the viewer is party to reach the client, so the
 * wording names the forwarder whenever it wasn't the viewer themselves.
 */
export function InternalForwardBanner({
  forwards,
  selfId,
  expandedForwardIds,
  onToggleForwardPreview,
}: InternalForwardBannerProps) {
  const allMine = forwards.every((f) => f.by.id === selfId);
  const heading = allMine
    ? forwards.length > 1
      ? `You forwarded this message ${forwards.length} times`
      : 'You forwarded this message'
    : forwards.length > 1
      ? `This message was forwarded ${forwards.length} times`
      : `${forwards[0].by.name} forwarded this message`;
  return (
    <div className="flex flex-col gap-1 text-xs">
      <div className="flex items-center gap-1.5 font-medium text-teal-600">
        <Forward size={13} />
        {heading}
      </div>
      <div className="pl-[18px] flex flex-col gap-0.5 text-muted-foreground">
        {forwards.map((f) => {
          const open = expandedForwardIds.has(f.messageId);
          return (
            <div key={f.messageId} className="flex flex-col">
              <button
                type="button"
                onClick={() => onToggleForwardPreview(f.messageId)}
                className="flex items-center gap-1 text-left hover:text-foreground"
              >
                <ChevronRight
                  size={12}
                  className={`shrink-0 transition-transform ${open ? 'rotate-90' : ''}`}
                />
                <span>
                  {f.by.id !== selfId && (
                    <>
                      by <span className="font-medium text-foreground">{f.by.name}</span>{' '}
                    </>
                  )}
                  to{' '}
                  <span className="font-medium text-foreground">
                    {f.to || 'unknown recipient'}
                  </span>{' '}
                  · {formatForwardTime(f.at)}
                </span>
              </button>
              {open && <InternalForwardPreview messageId={f.messageId} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
