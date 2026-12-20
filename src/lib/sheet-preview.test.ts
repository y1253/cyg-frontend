import { describe, expect, it } from 'vitest';
import {
  cellText,
  columnLetter,
  gridFromRows,
  gridFromWorksheet,
  parseCsv,
  type CellLike,
} from './sheet-preview';

describe('columnLetter', () => {
  it('names columns like Excel', () => {
    expect(columnLetter(1)).toBe('A');
    expect(columnLetter(26)).toBe('Z');
    expect(columnLetter(27)).toBe('AA');
    expect(columnLetter(52)).toBe('AZ');
    expect(columnLetter(703)).toBe('AAA');
  });
});

describe('cellText', () => {
  it('reads plain values', () => {
    expect(cellText(null)).toBe('');
    expect(cellText('Hydro')).toBe('Hydro');
    expect(cellText(12.5)).toBe('12.5');
    expect(cellText(0.1 + 0.2)).toBe('0.3');
    expect(cellText(true)).toBe('TRUE');
  });
  it('shows dates as days, with the time only when there is one', () => {
    expect(cellText(new Date(Date.UTC(2026, 11, 14)))).toBe('2026-12-14');
    expect(cellText(new Date(Date.UTC(2026, 11, 14, 9, 30)))).toBe('2026-12-14 09:30');
  });
  it('reads formulas, rich text, hyperlinks and errors', () => {
    expect(cellText({ formula: 'SUM(A1:A3)', result: 42 })).toBe('42');
    expect(cellText({ sharedFormula: 'B2', result: 'x' })).toBe('x');
    expect(cellText({ formula: 'NOW()' })).toBe('');
    expect(cellText({ richText: [{ text: 'Total ' }, { text: 'due' }] })).toBe('Total due');
    expect(cellText({ text: 'Site', hyperlink: 'https://x.test' })).toBe('Site');
    expect(cellText({ error: '#DIV/0!' })).toBe('#DIV/0!');
  });
});

describe('gridFromWorksheet', () => {
  const cells: Record<string, CellLike> = {
    '1,1': { address: 'A1', value: 'Merged', isMerged: true, master: { address: 'A1' } },
    '1,2': { address: 'B1', value: 'Merged', isMerged: true, master: { address: 'A1' } },
    '2,1': { address: 'A2', value: 5 },
    '2,2': { address: 'B2', value: { formula: 'A2*2', result: 10 } },
  };
  const sheet = {
    rowCount: 2,
    columnCount: 2,
    getCell: (r: number, c: number) => cells[`${r},${c}`] ?? { address: '?', value: null },
  };

  it('shows a merged range once', () => {
    const g = gridFromWorksheet(sheet);
    expect(g.columns).toEqual(['A', 'B']);
    expect(g.rows).toEqual([
      { n: 1, cells: ['Merged', ''] },
      { n: 2, cells: ['5', '10'] },
    ]);
    expect(g.truncatedRows).toBe(false);
  });

  it('cuts at the limits and says so', () => {
    const g = gridFromWorksheet(sheet, { maxRows: 1, maxCols: 1 });
    expect(g.rows).toEqual([{ n: 1, cells: ['Merged'] }]);
    expect(g.truncatedRows).toBe(true);
    expect(g.truncatedCols).toBe(true);
    expect(g.totalRows).toBe(2);
  });
});

describe('parseCsv', () => {
  it('splits rows and fields', () => {
    expect(parseCsv('a,b\r\n1,2\n3,4\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
      ['3', '4'],
    ]);
  });
  it('handles quotes, escaped quotes, commas and line breaks in a field', () => {
    expect(parseCsv('"Smith, J","say ""hi""","two\nlines"')).toEqual([
      ['Smith, J', 'say "hi"', 'two\nlines'],
    ]);
  });
  it('drops a BOM and keeps empty fields', () => {
    expect(parseCsv('\uFEFFx,,z')).toEqual([['x', '', 'z']]);
  });
  it('pads ragged rows in the grid', () => {
    const g = gridFromRows(parseCsv('a,b,c\n1'));
    expect(g.columns).toEqual(['A', 'B', 'C']);
    expect(g.rows[1].cells).toEqual(['1', '', '']);
  });
});

describe('a real exceljs workbook', () => {
  it('reads values, formulas, dates and merges after a save / load round trip', async () => {
    const { default: ExcelJS } = await import('exceljs');
    const out = new ExcelJS.Workbook();
    const ws = out.addWorksheet('Invoices');
    ws.getCell('A1').value = 'Title';
    ws.mergeCells('A1:C1');
    ws.getCell('A2').value = 100;
    ws.getCell('B2').value = { formula: 'A2*2', result: 200 };
    ws.getCell('C2').value = new Date(Date.UTC(2026, 11, 14));
    out.addWorksheet('Second').getCell('B3').value = 'x';
    const buf = await out.xlsx.writeBuffer();

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    expect(wb.worksheets.map((s) => s.name)).toEqual(['Invoices', 'Second']);
    const g = gridFromWorksheet(wb.worksheets[0]);
    expect(g.rows).toEqual([
      { n: 1, cells: ['Title', '', ''] },
      { n: 2, cells: ['100', '200', '2026-12-14'] },
    ]);
    expect(gridFromWorksheet(wb.worksheets[1]).rows[2].cells).toEqual(['', 'x']);
  });
});
