/** The `Select` value for "leave the category as it is" (base-ui wants a string). */
export const KEEP = "__keep__";

/** What the edit dialog is working on. */
export type Draft = {
  section: "names" | "items";
  mode: "add" | "edit";
  key: string;
  name: string;
  category: string;
  /** step11 part 5: a name with sub-names — rename only. */
  renameOnly?: boolean;
};
