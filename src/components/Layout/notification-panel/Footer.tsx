interface FooterProps {
  count: number;
  truncated: boolean;
  failed: { companyId: number; companyName: string }[];
  note?: string;
}

export function Footer({
  count,
  truncated,
  failed,
  note,
}: FooterProps) {
  // A failed sweep must never read as a clean inbox. The count can undercount; saying so
  // is the honest version of the server's "absent means unknown, not zero" rule.
  const names = failed.slice(0, 2).map((f) => f.companyName);
  const extra = failed.length - names.length;

  if (!truncated && failed.length === 0 && !note) return null;

  return (
    <div className="shrink-0 border-t px-3 py-2 text-[11px] text-muted-foreground">
      {note && <div>{note}</div>}
      {/* A caller-supplied note already says how many of how many, so the generic
          line would only contradict it with a smaller number. */}
      {truncated && !note && <div>Showing the {count} most recent.</div>}
      {failed.length > 0 && (
        <div>
          Couldn't check {names.join(', ')}
          {extra > 0 && ` +${extra} more`}.
        </div>
      )}
    </div>
  );
}
