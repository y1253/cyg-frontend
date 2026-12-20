import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  SHEET_PREVIEW_MAX_BYTES,
  gridFromRows,
  gridFromWorksheet,
  isCsvFile,
  parseCsv,
  type SheetGrid,
} from '@/lib/sheet-preview';

interface NamedGrid {
  name: string;
  grid: SheetGrid;
}

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; sheets: NamedGrid[] };

async function loadSheets(url: string, mimeType: string, filename: string): Promise<NamedGrid[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load this file (HTTP ${res.status}).`);
  const declared = Number(res.headers.get('content-length') ?? 0);
  if (declared > SHEET_PREVIEW_MAX_BYTES) throw new Error('This file is too large to preview.');
  const buf = await res.arrayBuffer();
  if (buf.byteLength > SHEET_PREVIEW_MAX_BYTES) throw new Error('This file is too large to preview.');

  if (isCsvFile(mimeType, filename)) {
    const text = new TextDecoder('utf-8').decode(buf);
    return [{ name: filename, grid: gridFromRows(parseCsv(text)) }];
  }

  // exceljs is ~1 MB — loaded only when somebody opens a spreadsheet.
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buf);
  } catch {
    throw new Error("This spreadsheet couldn't be read for a preview.");
  }
  const all = wb.worksheets;
  const visible = all.filter((s) => s.state !== 'hidden' && s.state !== 'veryHidden');
  return (visible.length ? visible : all).map((s) => ({
    name: s.name,
    grid: gridFromWorksheet(s),
  }));
}

function GridTable({ grid }: { grid: SheetGrid }) {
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

// The attachment viewer's body for an .xlsx / .xlsm / .csv (request #12): the file is
// fetched from its inline URL (token in the query string, like audio / video) and shown
// as a read-only grid, one tab per sheet. The viewer's toolbar keeps the Download button.
export function SheetPreview({
  url,
  mimeType,
  filename,
}: {
  url: string;
  mimeType: string;
  filename: string;
}) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [active, setActive] = useState(0);

  useEffect(() => {
    // Starts from 'loading' on mount; the viewer remounts it per file (key = url).
    let cancelled = false;
    loadSheets(url, mimeType, filename)
      .then((sheets) => !cancelled && setState({ status: 'ready', sheets }))
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : "Couldn't preview this file.";
        setState({ status: 'error', message });
      });
    return () => {
      cancelled = true;
    };
  }, [url, mimeType, filename]);

  if (state.status === 'loading') {
    return (
      <div className="flex h-[60dvh] w-full items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Loading spreadsheet…
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="flex h-[30dvh] w-full flex-col items-center justify-center gap-1 text-center text-sm">
        <span className="text-destructive">{state.message}</span>
        <span className="text-muted-foreground">Use the Download button to open it in Excel.</span>
      </div>
    );
  }
  if (state.sheets.length === 0) {
    return <p className="p-6 text-center text-sm text-muted-foreground">This workbook has no sheets.</p>;
  }

  const current = state.sheets[Math.min(active, state.sheets.length - 1)];
  return (
    <div className="flex h-[80dvh] w-full min-w-0 flex-col gap-2 self-stretch">
      {state.sheets.length > 1 && (
        <Tabs value={active} onValueChange={(v) => setActive(Number(v))} className="shrink-0">
          <TabsList className="max-w-full justify-start overflow-x-auto">
            {state.sheets.map((s, i) => (
              <TabsTrigger key={i} value={i} className="flex-none">
                {s.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}
      <GridTable grid={current.grid} />
    </div>
  );
}
