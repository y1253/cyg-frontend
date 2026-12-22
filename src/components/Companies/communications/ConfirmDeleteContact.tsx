import { Button } from '@/components/ui/button';
import type { Contact } from '@/api/contacts';

export function ConfirmDeleteContact({
  contact,
  pending,
  onCancel,
  onConfirm,
}: {
  contact: Contact;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-lg border bg-background p-4 shadow-xl">
        <h3 className="text-sm font-semibold">Delete {contact.name}?</h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Their calls and texts stay in the inbox — they will just show the number again.
          {contact.autoSource &&
            ' This contact comes from the Details tab, so saving that section will bring it back.'}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  );
}
