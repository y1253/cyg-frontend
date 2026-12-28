/** "1,200" → 1200; null when it is not a whole number from `min` to `max`. */
export function wholeOf(text: string, min: number, max: number): number | null {
  const t = text.trim().replace(/,/g, '');
  const n = Number(t);
  return /^\d+$/.test(t) && n >= min && n <= max ? n : null;
}

/** "$12.50" → 12.5; null when it is not an amount (at most 2 decimals) from `min` to `max`. */
export function amountOf(text: string, min: number, max: number): number | null {
  const t = text.trim().replace(/^\$/, '').replace(/,/g, '');
  const n = Number(t);
  return /^\d+(\.\d{1,2})?$/.test(t) && n >= min && n <= max ? n : null;
}
