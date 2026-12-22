import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ChangesSection } from './ai-instructions/ChangesSection';
import { EscalationsSection } from './ai-instructions/EscalationsSection';
import { InstructionsSection } from './ai-instructions/InstructionsSection';

/**
 * step12: what the customer site's AI is told, and who changed it. When a customer says the
 * AI got something wrong, the regular assistant hands the conversation to a stronger model,
 * which may rewrite these instructions on its own — every change is listed here and can be
 * reverted. Staff can edit any block, including the strong AI's own guide.
 */
export function AiInstructionsPanel() {
  return (
    <div className="flex flex-col gap-6">
      <Card className="border-indigo-100">
        <CardContent className="flex items-start gap-4 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <ShieldAlert size={20} />
          </span>
          <div className="text-sm">
            <p className="font-medium">How it works</p>
            <p className="text-muted-foreground">
              When a customer reports a mistake (a file read wrong, a receipt filed to the wrong transaction…), the
              assistant passes the conversation to a stronger AI. It checks what happened and, when the AI really was
              wrong, fixes the instructions below so it does not happen again. Changes apply within a minute; revert any
              of them here.
            </p>
          </div>
        </CardContent>
      </Card>
      <EscalationsSection />
      <ChangesSection />
      <InstructionsSection />
    </div>
  );
}
