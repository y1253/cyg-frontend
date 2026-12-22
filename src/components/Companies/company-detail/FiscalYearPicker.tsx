import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { selectItems } from '@/lib/select-items';
import { MONTHS } from './company-detail-utils';

// ─── Fiscal year picker (month + day) ─────────────────────────────────────────

interface FiscalYearPickerProps {
  value: string;
  onChange: (v: string) => void;
}

export function FiscalYearPicker({
  value,
  onChange,
}: FiscalYearPickerProps) {
  const parts = value ? value.split('-') : [];
  const selectedMonth = parts.length >= 2 ? parts[1] : null;
  const selectedDay   = parts.length >= 3 ? parts[2] : null;
  const maxDays = selectedMonth ? (MONTHS.find(m => m.value === selectedMonth)?.maxDay ?? 31) : 31;
  // Values are zero-padded ('01') but labelled bare ('1'), so the trigger needs the map.
  const dayItems = selectItems(
    Array.from({ length: maxDays }, (_, i) => i + 1),
    d => String(d).padStart(2, '0'),
    d => String(d),
  );

  function handleMonth(m: string | null) {
    if (!m) { onChange(''); return; }
    const max = MONTHS.find(x => x.value === m)?.maxDay ?? 31;
    const day = selectedDay && parseInt(selectedDay) <= max ? selectedDay : '01';
    onChange(`2000-${m}-${day}`);
  }

  function handleDay(d: string | null) {
    if (!d || !selectedMonth) return;
    onChange(`2000-${selectedMonth}-${d}`);
  }

  return (
    <div className="flex gap-2">
      <Select items={selectItems(MONTHS, m => m.value, m => m.label)} value={selectedMonth} onValueChange={handleMonth}>
        <SelectTrigger className="flex-1 h-8 text-sm">
          <SelectValue placeholder="Month" />
        </SelectTrigger>
        <SelectContent>
          {MONTHS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select items={dayItems} value={selectedDay} onValueChange={handleDay}>
        <SelectTrigger className="w-20 h-8 text-sm">
          <SelectValue placeholder="Day" />
        </SelectTrigger>
        <SelectContent>
          {Array.from({ length: maxDays }, (_, i) => {
            const d = (i + 1).toString().padStart(2, '0');
            return <SelectItem key={d} value={d}>{i + 1}</SelectItem>;
          })}
        </SelectContent>
      </Select>
    </div>
  );
}
