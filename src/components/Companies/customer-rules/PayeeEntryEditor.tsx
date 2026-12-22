import type { NamesFull, PayeeEntry } from "@/api/customerNames";
import { NameEditor } from "@/components/Companies/NameEditor";

/** One book entry's editor under its row (titled when the payee stands for several). */
export function PayeeEntryEditor({
  companyId,
  entry,
  titled,
  data,
  categories,
  canEdit,
}: {
  companyId: number;
  entry: PayeeEntry;
  titled: boolean;
  data: NamesFull;
  categories: string[];
  canEdit: boolean;
}) {
  return (
    <div className="border-t border-dashed">
      {titled && (
        <p className="bg-muted/40 px-4 pt-2 text-xs font-medium text-muted-foreground">
          {entry.kind === "sub" ? entry.sub.name : entry.name.name} ·{" "}
          {entry.kind === "sub" ? entry.sub.category : entry.name.category}
        </p>
      )}
      <NameEditor
        companyId={companyId}
        target={
          entry.kind === "name"
            ? { kind: "name", name: entry.name }
            : {
                kind: "sub",
                // The flat list serves no parent (nothing here reads it: no "Remove").
                sub: { ...entry.sub, parent: "" },
                descriptions: data.names.subDescriptions[entry.sub.id] ?? [],
                contains: data.names.subContains[entry.sub.id] ?? [],
                // QuickBooks has no parent to fold back into: no "Remove" here.
                last: false,
              }
        }
        data={data}
        categories={categories}
        canEdit={canEdit}
        dragDescription={() => null}
      />
    </div>
  );
}
