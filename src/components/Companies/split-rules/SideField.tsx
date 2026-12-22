import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Side } from "./split-rules";

export function SideField({
  label,
  side,
  onChange,
}: {
  label: string;
  side: Side;
  onChange: (s: Side) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label>{label}</Label>
      <div className="flex min-w-0 gap-1">
        <Input
          inputMode="decimal"
          className="min-w-0 flex-1"
          placeholder="off"
          value={side.value}
          onChange={(e) =>
            onChange({ ...side, value: e.target.value.replace(/[^0-9.]/g, "") })
          }
        />
        {(["PERCENT", "FIXED"] as const).map((m) => (
          <Button
            key={m}
            type="button"
            size="sm"
            variant={side.mode === m ? "default" : "outline"}
            className="h-9 w-9 px-0"
            onClick={() => onChange({ ...side, mode: m })}
          >
            {m === "PERCENT" ? "%" : "$"}
          </Button>
        ))}
      </div>
    </div>
  );
}
