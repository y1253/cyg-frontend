import { compact } from '@/api/aiCosts';
import type { CostTotals, CostType } from '@/api/costs';

/** The count line under a type's cost: "12 calls · 40K tokens", "5 out / 2 in · 9 segments", … */
export function detail(t: CostTotals, type: CostType): string {
  const n = (v: number) => v.toLocaleString();
  switch (type) {
    case 'ai':
      return `${n(t.ai.count)} calls · ${compact(t.ai.tokens)} tokens`;
    case 'sms':
      return `${n(t.sms.out)} out / ${n(t.sms.in)} in · ${n(t.sms.segments)} segments`;
    case 'whatsapp':
      return `${n(t.whatsapp.out)} out / ${n(t.whatsapp.in)} in`;
    case 'calls':
      return `${n(t.calls.count)} calls · ${n(t.calls.minutes)} min`;
  }
}
