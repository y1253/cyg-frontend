/** Request #88: the transactions an edit left as they are, and why. */
export function QbSkippedNote({ skipped }: { skipped: Array<{ count: number; why: string }> }) {
  if (!skipped.length) return null;
  return (
    <div className="rounded-md bg-muted p-2 text-xs">
      Saved. These stay as they are:
      <ul className="list-disc pl-5">
        {skipped.map((s) => (
          <li key={s.why}>
            {s.count}: {s.why}
          </li>
        ))}
      </ul>
    </div>
  );
}
