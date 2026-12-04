import type { MergeNamesBody } from "@/api/customerRules";

/** A name or sub-name — what is merged, or merged into. */
export type End =
  | { kind: "name"; name: string; wrapper: boolean; unclarified: boolean }
  | {
      kind: "sub";
      id: number;
      name: string;
      /** step8 part 2: absent on the QuickBooks-style list (it serves no parent). */
      parent?: string;
      category: string;
    };

export const label = (e: End) => e.name;

/**
 * Why `from` cannot be dropped on `to` (null = it can) — the customer API's own rules, so a
 * refused drop shows no-drop instead of failing on the server.
 */
export function refusal(from: End, to: End): string | null {
  if (from.kind === "name" && from.unclarified)
    return "Unclarified name cannot be merged";
  if (to.kind === "name" && to.unclarified)
    return "Nothing can be merged into Unclarified name";
  // 2026-11-27: a name with sub-names merges sub by sub (the customer API's `mergeWrapper`).
  if (from.kind === "name" && to.kind === "name" && from.name === to.name)
    return "Same name";
  if (from.kind === "name" && to.kind === "sub" && to.parent && to.parent === from.name)
    return "That is one of its own sub-names";
  if (from.kind === "sub" && to.kind === "sub" && from.id === to.id)
    return "Same sub-name";
  if (from.kind === "sub" && to.kind === "name" && from.parent && to.name === from.parent)
    return `It is already under ${from.parent}`;
  return null;
}

export function bodyOf(from: End, to: End): MergeNamesBody {
  if (from.kind === "name")
    return to.kind === "name"
      ? { from: from.name, into: to.name }
      : { from: from.name, intoSubNameId: to.id };
  return to.kind === "name"
    ? { fromSubNameId: from.id, into: to.name }
    : { fromSubNameId: from.id, intoSubNameId: to.id };
}

export function mergeText(from: End, to: End): string[] {
  const lines: string[] = [];
  const f = label(from);
  const t = label(to);
  if (from.kind === "name" && from.wrapper)
    lines.push(
      to.kind === "sub"
        ? `All of ${f}'s sub-names merge into ${t} and take its category; new transactions follow.`
        : `Each sub-name of ${f} joins ${t}'s sub-name of the same category, or moves under ${t} keeping its category; new transactions follow.`,
    );
  else if (to.kind === "name" && to.wrapper)
    lines.push(
      `Every transaction of ${f} moves under ${t}, into its sub-name of the same category (made if it has none), and new ones follow.`,
    );
  else if (to.kind === "sub")
    lines.push(
      `Every transaction of ${f} moves under ${t} and takes its category (${to.category}) and split rules, and new ones follow.`,
    );
  else if (from.kind === "sub")
    lines.push(
      `Every transaction of ${f} takes the plain name ${t} (no sub-name), its category and its split rules, and new ones follow.`,
    );
  else
    lines.push(
      `Every transaction of ${f} takes the name ${t}, its category and its split rules, and new ones follow.`,
    );
  lines.push(
    from.kind === "sub"
      ? `${f} is removed — its files go along.`
      : `${f}'s own category and split rules are dropped.`,
  );
  // step11 part 7: QuickBooks itself is never merged.
  lines.push(
    "QuickBooks keeps both payees and what is already there; the moved transactions go to QuickBooks under the new name on the next push.",
  );
  lines.push("Dragging back cannot split them again.");
  return lines;
}
