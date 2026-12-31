/** Request #91: a closed QuickBooks account our app opened and could not leave as it was. */
export function QbAccountNotes({ notes }: { notes: string[] | undefined }) {
  if (!notes?.length) return null;
  return (
    <ul className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {notes.map((n) => (
        <li key={n} className="break-words">
          {n}
        </li>
      ))}
    </ul>
  );
}
