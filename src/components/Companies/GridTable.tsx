import type { SheetGrid } from '@/lib/sheet-preview';

export function GridTable({ grid }: { grid: SheetGrid }) {
  if (grid.rows.length === 0) {
    return <p className="p-6 text-center text-sm text-muted-foreground">This sheet is empty.</p>;
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="min-h-0 flex-1 overflow-auto rounded-md bg-white ring-1 ring-border">
        <table className="border-collapse text-xs text-foreground">
          <thead>
            <tr>
              <th className="sticky top-0 left-0 z-20 min-w-10 border border-border bg-muted" />
              {grid.columns.map((c) => (
                <th
                  key={c}
                  className="sticky top-0 z-10 min-w-20 border border-border bg-muted px-2 py-1 font-medium text-muted-foreground"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row) => (
              <tr key={row.n}>
                <th className="sticky left-0 z-10 border border-border bg-muted px-2 py-1 text-right font-medium text-muted-foreground">
                  {row.n}
                </th>
                {row.cells.map((cell, i) => (
                  <td
                    key={i}
                    title={cell.length > 40 ? cell : undefined}
                    className="max-w-[20rem] truncate border border-border px-2 py-1 whitespace-pre"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(grid.truncatedRows || grid.truncatedCols) && (
        <p className="shrink-0 text-xs text-muted-foreground">
          Showing the first {grid.rows.length.toLocaleString()} of {grid.totalRows.toLocaleString()} rows
          {grid.truncatedCols
            ? ` and ${grid.columns.length} of ${grid.totalCols} columns`
            : ''}{' '}
          — download the file to see everything.
        </p>
      )}
    </div>
  );
}
