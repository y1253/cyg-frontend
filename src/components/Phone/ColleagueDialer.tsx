import { useState } from 'react';
import { Loader2, PhoneOutgoing } from 'lucide-react';
import { usePresence } from '@/hooks/phone/usePresence';
import { useUserDirectory } from '@/hooks/users/useUserDirectory';
import { useInternalDial } from '@/hooks/internal/useInternalDial';
import { callBlockedReason } from '@/components/Companies/communications/call-busy';

export function ColleagueDialer({
  open,
  selfId,
  calls,
  onCalled,
}: {
  open: boolean;
  selfId: number | undefined;
  calls: { info: { companyId: number; kind?: 'company' | 'internal' } }[];
  onCalled: () => void;
}) {
  const { data: directory } = useUserDirectory(open);
  const { data: presence } = usePresence(open);
  const { dial, isPending } = useInternalDial();
  const [error, setError] = useState<string | null>(null);

  const online = new Set(presence?.userIds ?? []);
  const onCall = new Set(presence?.busyUserIds ?? []);

  /**
   * `companyId: -1` with `activeCall: undefined`, exactly as the internal tab does: a
   * staff call sits on no company's line, so nothing in `calls` can match it and only
   * the "a call is already being placed" clause can fire.
   */
  const blocked = callBlockedReason({
    activeCall: undefined,
    local: {
      calls: calls.map((c) => ({
        companyId: c.info.companyId,
        kind: c.info.kind,
      })),
    },
    companyId: -1,
    starting: isPending,
  });

  const people = (directory ?? []).filter((u) => u.id !== selfId);

  return (
    <div className="flex flex-col">
      <div className="border-b px-3 py-2">
        <p className="text-sm font-semibold">Call a colleague</p>
        <p className="text-xs text-muted-foreground">
          Staff to staff — no phone number involved.
        </p>
      </div>

      {error && (
        <p className="border-b bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="max-h-72 overflow-y-auto py-1">
        {people.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-muted-foreground">
            No colleagues to call.
          </p>
        ) : (
          people.map((u) => {
            const busy = onCall.has(u.id);
            const state = busy ? 'On a call' : online.has(u.id) ? 'Available' : 'Away';
            return (
              <button
                key={u.id}
                type="button"
                /**
                 * ⚠️ Disabled by `blocked` ONLY — NEVER by presence.
                 *
                 * Presence is advisory: a colleague with the app closed is absent from
                 * it, and so is one whose heartbeat is a second late. Greying those out
                 * would make a perfectly reachable person unreachable from here, which is
                 * the exact failure the presence route's own docblock warns about. The
                 * dot is a hint; the button always works.
                 */
                disabled={!!blocked}
                title={blocked ?? `Call ${u.name}`}
                onClick={() => {
                  setError(null);
                  dial(u.id, {
                    peerName: u.name,
                    onSuccess: onCalled,
                    onError: setError,
                  });
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span
                  aria-hidden
                  className={[
                    'size-2 shrink-0 rounded-full',
                    busy
                      ? 'bg-amber-500'
                      : online.has(u.id)
                        ? 'bg-green-500'
                        : 'bg-muted-foreground/30',
                  ].join(' ')}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{u.name}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {state}
                  </span>
                </span>
                {isPending ? (
                  <Loader2
                    size={14}
                    className="shrink-0 animate-spin text-muted-foreground"
                  />
                ) : (
                  <PhoneOutgoing size={14} className="shrink-0 text-green-700" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
