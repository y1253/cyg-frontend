import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { EmailProvider } from "@/api/gmail";
import { DomainMailboxForm } from './DomainMailboxForm';

/**
 * step8 (2026-12-15): give a company an address on our own domain
 * (`<name>@email.cygfinance.com`). Mail to it arrives through SendGrid and is stored by us;
 * it shows in the Communications tab like Gmail / Outlook. Replaces a connected mailbox.
 */
export interface DomainMailboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: number;
  /** The address the company has now, when it has one. */
  currentAddress?: string | null;
  currentProvider?: EmailProvider | null;
  /** Suggested "From" name — the company's name. */
  defaultName?: string;
}

export function DomainMailboxDialog(props: DomainMailboxDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* Mounted only while open, so each opening starts from the current values. */}
        {props.open && <DomainMailboxForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}
