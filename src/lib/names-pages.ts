import type { NamesFull, NamesPage } from '@/api/customerNames';

/**
 * 2026-12-01: the loaded pages of the Rules tab's Names list as ONE `NamesFull`, the shape the
 * name editor, the drag targets and the split-rule labels already read. Unclarified (kept out
 * of the paged list by the customer API) goes first, as it did. Null until page 0 is in.
 */
export function mergeNamesPages(pages: ReadonlyArray<NamesPage | null>): NamesFull | null {
  const first = pages[0];
  if (!first?.staffHead) return null;
  const names = first.head?.unclarified ? [first.head.unclarified] : [];
  const subNames: NamesFull['subNames'] = [];
  const subDescriptions: NamesFull['names']['subDescriptions'] = {};
  const subContains: NamesFull['names']['subContains'] = {};
  const seen = new Set(names.map((n) => n.name.toLowerCase()));
  for (const p of pages) {
    if (!p) continue;
    for (const n of p.names) {
      // A rename between two page loads can shift a name onto the next page too.
      if (seen.has(n.name.toLowerCase())) continue;
      seen.add(n.name.toLowerCase());
      names.push(n);
    }
    subNames.push(...p.subNames);
    Object.assign(subDescriptions, p.subDescriptions);
    Object.assign(subContains, p.subContains);
  }
  return {
    names: { names, groups: first.head?.groups ?? [], subDescriptions, subContains },
    subNames,
    tax: first.staffHead.tax,
    columns: first.staffHead.columns,
    nameAnswers: first.staffHead.nameAnswers,
  };
}
