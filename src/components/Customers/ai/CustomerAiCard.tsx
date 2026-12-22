import { Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCustomerAi } from '@/hooks/ai-review/useCustomerAi';
import { useDeleteCustomerAiRule } from '@/hooks/ai-review/useDeleteCustomerAiRule';
import { fmtDateTime } from '../customer-format';
import { MessageRow } from './MessageRow';

/**
 * Customer detail page: what the customer site's AI assistant learned about this customer
 * (their private rules, active at once — staff can remove one) and every message between
 * them and the assistant on every channel, with what the assistant changed (step11).
 */
export function CustomerAiCard({ customerId }: { customerId: number }) {
  const { data, isLoading, isError } = useCustomerAi(customerId);
  const remove = useDeleteCustomerAiRule(customerId);
  const rules = data?.rules ?? [];
  const messages = data?.messages ?? [];

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles size={14} className="text-muted-foreground" />
          AI assistant
          <span className="font-normal text-muted-foreground">· {messages.length} messages</span>
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          What the assistant learned about this customer, and their conversations on the site, by text and by WhatsApp.
        </p>
      </CardHeader>
      {isLoading ? (
        <div className="p-4">
          <div className="h-12 animate-pulse rounded-md bg-muted" />
        </div>
      ) : isError ? (
        <p className="p-6 text-center text-sm text-destructive">Could not load the AI assistant history.</p>
      ) : (
        <CardContent className="flex flex-col gap-5 py-4">
          <section>
            <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Private rules · {rules.length}
            </h4>
            {!rules.length ? (
              <p className="text-sm text-muted-foreground">The assistant has not learned anything private yet.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {rules.map((r) => (
                  <li key={r.id} className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p>{r.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {r.companyName ?? 'Personal book'} · {r.topic.toLowerCase()} · {fmtDateTime(r.createdAt)}
                      </p>
                    </div>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      title="Delete rule"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(r.id)}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {remove.error && <p className="mt-2 text-xs text-destructive">{remove.error.message}</p>}
          </section>

          <section>
            <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Messages</h4>
            {!messages.length ? (
              <p className="text-sm text-muted-foreground">No messages with the assistant yet.</p>
            ) : (
              <ul className="flex max-h-[32rem] flex-col gap-2 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <MessageRow key={m.id} m={m} />
                ))}
              </ul>
            )}
          </section>
        </CardContent>
      )}
    </Card>
  );
}
