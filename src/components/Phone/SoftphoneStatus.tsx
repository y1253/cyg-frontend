import { useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useAuth } from '@/context/AuthContext';
import { useSoftphone } from '@/context/SoftphoneContext';
import { ColleagueDialer } from './ColleagueDialer';

/**
 * The phone in the header: what state the softphone is in, and who you can ring.
 *
 * ── THE INDICATOR HALF, WHICH MUST SURVIVE ────────────────────────────────────
 * This started life as a status pill and nothing else, because a softphone that silently
 * failed to register looks EXACTLY like a quiet afternoon — an ambiguity that cost
 * several rounds of "no calls are coming in" during the calling increment. Whatever else
 * this grows into, it must keep distinguishing "registered" from "not" at a glance.
 *
 * ── THE DIALER HALF ───────────────────────────────────────────────────────────
 * Calling a colleague used to mean navigating into the internal workspace, opening its
 * Communications tab and using "New call" — three steps and a page load for the most
 * common call in the firm. The icon was already on every page; it just was not clickable.
 *
 * Deliberately colleagues ONLY. Dialling a client needs a company's support number as the
 * caller ID, so it belongs on that company's page where the number is unambiguous; there
 * is no sensible answer to "which of our numbers is this call from" up here.
 */
export function SoftphoneStatus() {
  const { status, calls } = useSoftphone();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  // Nothing configured server-side: not a fault, and not worth a phone icon on every
  // page that cannot do anything.
  if (status === 'unavailable') return null;

  const label: Record<string, string> = {
    idle: 'Phone: starting…',
    connecting: 'Phone: connecting…',
    registered: 'Phone: ready for calls',
    failed: 'Phone: NOT connected — you will not receive calls',
  };
  const ok = status === 'registered';
  const pending = status === 'idle' || status === 'connecting';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        title={`${label[status]} — click to call a colleague`}
        aria-label={`${label[status]}. Call a colleague`}
        className={[
          'flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition-colors',
          ok
            ? 'bg-green-100 text-green-700 hover:bg-green-200'
            : pending
              ? 'bg-muted text-muted-foreground hover:bg-muted/80'
              : 'bg-red-100 text-red-700 hover:bg-red-200',
        ].join(' ')}
      >
        {ok ? <Phone size={11} /> : <PhoneOff size={11} />}
        {/* The word is the first thing to go on a narrow screen: the header already
            carries a hamburger, the title, the missed-call pill, the bell and the
            avatar. The icon and its colour say the state on their own. */}
        <span className="hidden sm:inline">
          {ok ? 'Phone' : pending ? '…' : 'Offline'}
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <ColleagueDialer
          open={open}
          selfId={user?.id}
          calls={calls}
          onCalled={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
