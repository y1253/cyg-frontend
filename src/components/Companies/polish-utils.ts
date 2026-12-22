/**
 * A length budget for the polished reply, for the channels where length costs something.
 *
 * `hard` is the difference that matters. A text over 160 characters is *legal* — it just
 * costs another segment — so going over warns and still allows Accept. A WhatsApp caption
 * over 1024 is refused by Meta, so accepting it would produce a send that fails later,
 * away from the thing that caused it; there, Accept is blocked.
 */
export interface PolishBudget {
  maxChars: number;
  /** True when the provider refuses anything longer, rather than just charging more. */
  hard: boolean;
  /** What to call it in the warning, e.g. "one text message". */
  label: string;
  /** Whether the user has asked to keep within it. Unticked sends no limit at all. */
  enabled: boolean;
}

/** The limit actually sent with the request: none unless the user ticked the toggle. */
export const requested = (budget?: PolishBudget): number | undefined =>
  budget?.enabled ? budget.maxChars : undefined;
