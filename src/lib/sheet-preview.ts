// Pure helpers for the spreadsheet preview (request #12, 2026-12-20): an emailed
// .xlsx / .csv is shown in the attachment viewer instead of only being downloadable.
// The parsing library (exceljs) is lazy-loaded by SheetPreview; everything here works
// on plain shapes so it can be tested without it.

export const SHEET_PREVIEW_MAX_ROWS = 1000;
export const SHEET_PREVIEW_MAX_COLS = 50;
/** Bigger files are not fetched for a preview — the viewer asks to download them. */
export const SHEET_PREVIEW_MAX_BYTES = 15 * 1024 * 1024;

export interface SheetGrid {
  /** Column headers, "A", "B", … */
  columns: string[];
  /** Each shown row with its 1-based sheet row number. */
  rows: { n: number; cells: string[] }[];
  totalRows: number;
  totalCols: number;
  truncatedRows: boolean;
  truncatedCols: boolean;
}

export interface GridLimits {
  maxRows: number;
  maxCols: number;
}

const DEFAULT_LIMITS: GridLimits = {
  maxRows: SHEET_PREVIEW_MAX_ROWS,
  maxCols: SHEET_PREVIEW_MAX_COLS,
};

/** A CSV (parsed here) rather than a workbook (parsed by exceljs). */
export function isCsvFile(mimeType: string, filename: string): boolean {
  const mime = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  if (mime === 'text/csv' || mime === 'application/csv') return true;
  return /\.csv$/i.test(filename ?? '');
}

/** 1 → "A", 26 → "Z", 27 → "AA". */
export function columnLetter(n: number): string {
  let s = '';
  let x = n;
  while (x > 0) {
    const r = (x - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s;
}

function dateText(d: Date): string {
  if (Number.isNaN(d.getTime())) return '';
  // Excel dates carry no zone; exceljs hands them over as UTC.
  const day = d.toISOString().slice(0, 10);
  const time = d.toISOString().slice(11, 19);
  return time === '00:00:00' ? day : `${day} ${time.slice(0, 5)}`;
}

/**
 * The text of one exceljs cell value: a formula shows its saved result, rich text its
 * plain text, a hyperlink its label, a date as YYYY-MM-DD, a float without binary noise.
 */
export function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return dateText(value);
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(Number(value.toPrecision(15))) : '';
  }
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'object') {
    const v = value as Record<string, unknown>;
    if (Array.isArray(v.richText)) {
      return (v.richText as { text?: unknown }[])
        .map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('');
    }
    if ('formula' in v || 'sharedFormula' in v || 'result' in v) return cellText(v.result);
    if (typeof v.error === 'string') return v.error;
    if ('text' in v) return cellText(v.text);
  }
  return '';
}

function build(
  totalRows: number,
  totalCols: number,
  cellAt: (r: number, c: number) => string,
  limits: GridLimits,
): SheetGrid {
  const nRows = Math.min(totalRows, limits.maxRows);
  const nCols = Math.min(totalCols, limits.maxCols);
  const rows: SheetGrid['rows'] = [];
  for (let r = 1; r <= nRows; r++) {
    const cells: string[] = [];
    for (let c = 1; c <= nCols; c++) cells.push(cellAt(r, c));
    rows.push({ n: r, cells });
  }
  return {
    columns: Array.from({ length: nCols }, (_, i) => columnLetter(i + 1)),
    rows,
    totalRows,
    totalCols,
    truncatedRows: totalRows > nRows,
    truncatedCols: totalCols > nCols,
  };
}

/** The bit of an exceljs Cell the grid reads. */
export interface CellLike {
  value: unknown;
  address: string;
  isMerged?: boolean;
  master?: { address: string };
}

/** The bit of an exceljs Worksheet the grid reads. */
export interface WorksheetLike {
  rowCount: number;
  columnCount: number;
  getCell(row: number, col: number): CellLike;
}

/** A worksheet as a grid. A merged range shows its value once, in its top-left cell. */
export function gridFromWorksheet(
  sheet: WorksheetLike,
  limits: GridLimits = DEFAULT_LIMITS,
): SheetGrid {
  return build(
    sheet.rowCount,
    sheet.columnCount,
    (r, c) => {
      const cell = sheet.getCell(r, c);
      if (cell.isMerged && cell.master && cell.master.address !== cell.address) return '';
      return cellText(cell.value);
    },
    limits,
  );
}

/** Rows of strings (a parsed CSV) as a grid. */
export function gridFromRows(
  data: string[][],
  limits: GridLimits = DEFAULT_LIMITS,
): SheetGrid {
  const totalCols = data.reduce((m, row) => Math.max(m, row.length), 0);
  return build(data.length, totalCols, (r, c) => data[r - 1]?.[c - 1] ?? '', limits);
}

/**
 * RFC 4180 CSV: commas, double-quoted fields with "" escapes and line breaks inside,
 * CRLF / LF / CR line ends, a leading BOM dropped, a trailing empty line ignored.
 */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"' && field === '') {
      quoted = true;
      i++;
    } else if (ch === ',') {
      row.push(field);
      field = '';
      i++;
    } else if (ch === '\r' || ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += ch === '\r' && src[i + 1] === '\n' ? 2 : 1;
    } else {
      field += ch;
      i++;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
