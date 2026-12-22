import { Sparkles } from 'lucide-react';
import type { AiRuleStatus } from '@/api/aiRules';
import { Card, CardContent } from '@/components/ui/card';
import { RuleSection } from './RuleSection';

const SECTIONS: { status: AiRuleStatus; title: string; empty: string }[] = [
  { status: 'PENDING', title: 'Waiting for review', empty: 'Nothing to review.' },
  { status: 'ACTIVE', title: 'Active', empty: 'No active rules yet.' },
  { status: 'REJECTED', title: 'Rejected', empty: 'None rejected.' },
];

/**
 * Firm-wide rules the customer site's AI assistant proposed from a customer's chat (step11).
 * Nothing here reaches any AI step until it is approved: one customer's chat must never
 * change how every customer's books are read. Rules private to one customer apply at once
 * and are shown on that customer's page instead.
 */
export function AiRulesPanel() {
  return (
    <div className="flex flex-col gap-5">
      <Card className="border-indigo-100">
        <CardContent className="flex items-start gap-4 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Sparkles size={20} />
          </span>
          <div className="text-sm">
            <p className="font-medium">How it works</p>
            <p className="text-muted-foreground">
              When a customer explains to the AI why a receipt was not matched, it saves a short rule. Rules that would
              help every customer wait here; once approved, every AI step reads them before it works. Keep them short.
            </p>
          </div>
        </CardContent>
      </Card>
      {SECTIONS.map((s) => (
        <RuleSection key={s.status} {...s} />
      ))}
    </div>
  );
}
