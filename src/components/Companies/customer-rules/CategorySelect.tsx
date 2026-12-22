import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** A category picker whose last item is "New category…" (step8). */
export function CategorySelect({
  value,
  disabled,
  items,
  onValueChange,
}: {
  value: string;
  disabled: boolean;
  items: Record<string, string>;
  onValueChange: (v: string | null) => void;
}) {
  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={onValueChange}
    >
      <SelectTrigger size="sm" className="w-full min-w-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {Object.entries(items).map(([k, v]) => (
          <SelectItem key={k} value={k}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
