import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { GmailAccount } from '@/api/gmail';

interface DisconnectMailboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The company's connected mailbox (Gmail, Outlook or the CYG address). */
  gmailAccount: GmailAccount | null | undefined;
  pending: boolean;
  onConfirm: () => void;
}

// ─── Disconnect Gmail confirmation ────────────────────────────────────────────

export function DisconnectMailboxDialog({
  open,
  onOpenChange,
  gmailAccount,
  pending,
  onConfirm,
}: DisconnectMailboxDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {gmailAccount?.provider === 'DOMAIN'
              ? 'Remove the CYG address?'
              : `Disconnect ${gmailAccount?.provider === 'MICROSOFT' ? 'Outlook' : 'Gmail'}?`}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          This will remove access to{' '}
          <strong>{gmailAccount?.emailAddress ?? gmailAccount?.gmailAddress}</strong>.{' '}
          {gmailAccount?.provider === 'DOMAIN'
            ? 'Mail sent to it stops arriving; the emails already received are kept and come back if the address is given again.'
            : 'You can reconnect anytime from the Billing section.'}
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? 'Disconnecting…' : 'Disconnect'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
