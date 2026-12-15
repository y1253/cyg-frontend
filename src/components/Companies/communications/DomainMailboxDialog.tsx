import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CYG_MAIL_DOMAIN, type EmailProvider } from "@/api/gmail";
import { useAssignDomainMailbox } from "@/hooks/useAssignDomainMailbox";

/**
 * step8 (2026-12-15): give a company an address on our own domain
 * (`<name>@email.cygfinance.com`). Mail to it arrives through SendGrid and is stored by us;
 * it shows in the Communications tab like Gmail / Outlook. Replaces a connected mailbox.
 */
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: number;
  /** The address the company has now, when it has one. */
  currentAddress?: string | null;
  currentProvider?: EmailProvider | null;
  /** Suggested "From" name — the company's name. */
  defaultName?: string;
}

export function DomainMailboxDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* Mounted only while open, so each opening starts from the current values. */}
        {props.open && <DomainMailboxForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function DomainMailboxForm({
  onOpenChange,
  companyId,
  currentAddress,
  currentProvider,
  defaultName,
}: Props) {
  const assign = useAssignDomainMailbox(companyId);
  const [local, setLocal] = useState(
    currentProvider === "DOMAIN" && currentAddress
      ? currentAddress.split("@")[0]
      : "",
  );
  const [name, setName] = useState(defaultName ?? "");
  const [error, setError] = useState<string | null>(null);

  const replacing =
    currentProvider && currentProvider !== "DOMAIN"
      ? currentProvider === "MICROSOFT"
        ? "Outlook"
        : "Gmail"
      : null;

  const submit = () => {
    const localPart = local.trim().toLowerCase();
    if (!localPart) {
      setError("Type the part before the @.");
      return;
    }
    setError(null);
    assign.mutate(
      { localPart, displayName: name.trim() || undefined },
      {
        onSuccess: () => onOpenChange(false),
        onError: (e) => setError(e instanceof Error ? e.message : String(e)),
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>CYG email address</DialogTitle>
        <DialogDescription>
          Emails sent to this address show in the company's Communications tab,
          and replies go out from it.
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="cyg-mail-local">Address</Label>
          <div className="flex items-center rounded-md border focus-within:ring-2 focus-within:ring-teal-500/30">
            <Input
              id="cyg-mail-local"
              autoFocus
              value={local}
              onChange={(e) => setLocal(e.target.value.replace(/\s/g, ""))}
              placeholder="abcbakery"
              className="border-0 shadow-none focus-visible:ring-0 rounded-r-none"
            />
            <span className="px-3 text-sm text-muted-foreground whitespace-nowrap select-none">
              @{CYG_MAIL_DOMAIN}
            </span>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cyg-mail-name">Sender name (optional)</Label>
          <Input
            id="cyg-mail-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ABC Bakery"
            maxLength={191}
          />
        </div>
        {replacing && (
          <p className="text-xs rounded-md bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2">
            This replaces the connected {replacing} account — a company uses one
            mailbox at a time.
          </p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={assign.isPending}
            className="bg-teal-600 hover:bg-teal-700 text-white"
          >
            {assign.isPending ? "Saving…" : "Save address"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
