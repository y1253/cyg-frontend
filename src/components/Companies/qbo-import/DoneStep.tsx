import { Check } from 'lucide-react';
import { type ImportSnapshot } from '@/api/qboImport';

export function DoneStep({ s }: { s: ImportSnapshot }) {
  const r = s.result;
  if (!r) return <p className="text-sm">{s.error ?? 'Done.'}</p>;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Check className="size-4 text-teal-600" />
        {r.rules} rule{r.rules === 1 ? '' : 's'} saved
        {r.subNames ? `, ${r.subNames} sub-name${r.subNames === 1 ? '' : 's'}` : ''}
        {r.historyFixed ? `, ${r.historyFixed} QuickBooks transaction(s) fixed` : ''}.
      </p>
      {r.categoriesCreated.length > 0 && (
        <p className="text-muted-foreground">
          New categories: {r.categoriesCreated.join(', ')}
        </p>
      )}
      {!!r.columns && (
        <p className="text-muted-foreground">
          QuickBooks classes / locations / customers / custom fields: {r.columns} column
          {r.columns === 1 ? '' : 's'}, set as the default of {r.defaults ?? 0}{' '}
          name{r.defaults === 1 ? '' : 's'}
          {r.cells
            ? ` and filled in on ${r.cells} transaction${r.cells === 1 ? '' : 's'}`
            : ''}
          .
        </p>
      )}
      <p className={r.turnedOn ? 'text-teal-700' : 'text-muted-foreground'}>
        {r.turnedOn
          ? 'Bank transactions now go to QuickBooks.'
          : s.turnOn
            ? 'Sending to QuickBooks was not switched on.'
            : 'Sending to QuickBooks is unchanged.'}
      </p>
      {/* The sync that follows the import reports here (and on the QuickBooks card). */}
      {s.log.length > 0 && <p className="text-muted-foreground">{s.log[s.log.length - 1]}</p>}
      {s.error &&<p className="text-destructive">{s.error}</p>}
      {[...r.errors, ...r.historyErrors].length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50/50 p-3">
          <p className="mb-1 font-medium">Left as they were:</p>
          <ul className="list-disc pl-5 text-xs">
            {[...r.errors, ...r.historyErrors].slice(0, 40).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
