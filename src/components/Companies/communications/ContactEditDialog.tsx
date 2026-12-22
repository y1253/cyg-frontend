import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import type { Contact, ContactInput } from '@/api/contacts';
import { ContactForm } from './ContactForm';

/**
 * Add or edit one contact.
 *
 * The form is a SEPARATE inner component mounted under a key, rather than one component
 * resyncing its fields from props in an effect. Same reason `DialPad` is keyed on the
 * call sid: the fields' initial values are the identity of what is being edited, so
 * remounting is the whole reset — no effect, no stale draft resumed when the dialog is
 * reopened on a different row, and nothing for the `set-state-in-effect` lint rule to
 * object to.
 */
export function ContactEditDialog({
  open,
  onOpenChange,
  contact,
  onSave,
  pending,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null when adding. */
  contact: Contact | null;
  onSave: (data: ContactInput) => void;
  pending: boolean;
  error: string | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{contact ? 'Edit contact' : 'New contact'}</DialogTitle>
        </DialogHeader>
        {open && (
          <ContactForm
            key={contact?.id ?? 'new'}
            contact={contact}
            onSave={onSave}
            onCancel={() => onOpenChange(false)}
            pending={pending}
            error={error}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
