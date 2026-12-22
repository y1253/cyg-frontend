import { Loader2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { UserAutocomplete } from './UserAutocomplete';
import type { DirectoryUser } from '@/api/internalMessages';

interface InternalDialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The colleague picked so far — at most one. */
  picked: number[];
  onPickedChange: (picked: number[]) => void;
  directory: DirectoryUser[];
  /** The caller, left out of the list. */
  selfId?: number;
  error: string | null;
  signedOut: boolean;
  pending: boolean;
  onCall: (calleeId: number | undefined) => void;
}

/** "New call" — call a colleague, lifted from the retired InternalCallsTab. */
export function InternalDialDialog({
  open,
  onOpenChange,
  picked,
  onPickedChange,
  directory,
  selfId,
  error,
  signedOut,
  pending,
  onCall,
}: InternalDialDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Call a colleague</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <UserAutocomplete
            // One person per call. Committing a second replaces the first, so the
            // control cannot get into a state the API would reject.
            value={picked.slice(0, 1)}
            onChange={(next) => onPickedChange(next.slice(-1))}
            users={directory.filter((u) => u.id !== selfId)}
            placeholder="Type a name…"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {signedOut && <p className="text-sm text-red-600">You are signed out.</p>}
        </div>

        <DialogFooter>
          <DialogClose>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button
            onClick={() => onCall(picked[0])}
            disabled={!picked.length || pending}
            className="bg-teal-600 text-white hover:bg-teal-500"
          >
            {pending ? (
              <Loader2 size={14} className="mr-1.5 animate-spin" />
            ) : (
              <Phone size={14} className="mr-1.5" />
            )}
            Call
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
