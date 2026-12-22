import type { NamesFull, SplitGroup, SplitRule } from "@/api/customerNames";

export type Tax = NamesFull["tax"];

/** What the split-rule window works on (no rule / group = a new one). */
export type SplitTarget =
  | { kind: "rule"; rule?: SplitRule }
  | { kind: "group"; group?: SplitGroup };

/** "In 5% · Out $2.00" — a rule's rates as the customer site shows them. */
export function rateLabel(rule: SplitRule): string {
  return rule.rates
    .map(
      (r) =>
        `${r.kind === "SALES" ? "In" : "Out"} ${
          r.mode === "FIXED" ? `$${(r.amount ?? 0).toFixed(2)}` : `${r.rate}%`
        }`,
    )
    .join(" · ");
}

/** One side (In / Out) of the rule form: a value and % or $; blank = off. */
export interface Side {
  value: string;
  mode: "PERCENT" | "FIXED";
}
