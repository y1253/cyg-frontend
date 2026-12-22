/** Shared "gone" state of both forward previews, so they say the same thing. */
export function ForwardPreviewMissing() {
  return (
    <div className="text-xs text-muted-foreground py-2">
      This forwarded message is no longer available.
    </div>
  );
}
