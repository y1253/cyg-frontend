/** A price as the text of its input ('' when there is none). */
export const text = (v: number | null) => (v === null ? '' : String(v));
