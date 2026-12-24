import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCustomerInbox } from '@/hooks/intake/useCustomerInbox';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '../customer-format';

const STATUS: Record<string, { label: string; tone: string }> = {
  ANSWERED: { label: 'Answered', tone: 'bg-emerald-50 text-emerald-700' },
  FILED: { label: 'Filed', tone: 'bg-sky-50 text-sky-700' },
  UNKNOWN_SENDER: { label: 'No account', tone: 'bg-amber-50 text-amber-700' },
  SKIPPED: { label: 'Skipped', tone: 'bg-slate-100 text-slate-600' },
  FAILED: { label: 'Failed', tone: 'bg-red-50 text-red-700' },
};

/**
 * ADMIN: the customer inbox (step12) — the address customers email statements, receipts and
 * questions to. Since step11 (2026-12-24) it is agent@<our domain> on SendGrid (nothing to
 * connect): the sender is matched to a customer by their account email, files go into their
 * books and the AI answers in the thread. A sender with no account is told to sign up.
 */
export function CustomerInboxPanel() {
  const navigate = useNavigate();
  const inbox = useCustomerInbox();
  const data = inbox.data;

  return (
    <div className="flex flex-col gap-5">
      <Card className="border-indigo-100">
        <CardContent className="flex items-start gap-4 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Mail size={18} />
          </span>
          <div className="text-sm">
            <p className="font-medium">How it works</p>
            <p className="text-muted-foreground">
              Customers email this address from the email on their cygfinance.com account. Attachments (statements,
              receipts, cheques, voice notes) go straight into their books, and the AI assistant answers their
              questions in the same thread. Anyone without an account is told to create one. Auto-replies and
              newsletters are ignored.
            </p>
          </div>
        </CardContent>
      </Card>

      {inbox.isLoading ? null : (
        <Card>
          <CardContent className="flex flex-col gap-2 py-5">
            {data?.address ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-base font-semibold">{data.address}</p>
                <Badge variant="secondary">Our domain</Badge>
                {!data.replying && (
                  <Badge className="bg-amber-50 text-amber-700" title="INTAKE_AI_REPLY is off on the server">
                    Filing only — AI replies off
                  </Badge>
                )}
              </div>
            ) : (
              <p className="flex items-start gap-1.5 text-sm text-red-700">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>The inbox address is not set — add CUSTOMER_ALIAS to the server&apos;s .env.</span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Every email to this address arrives through SendGrid and is answered from it.
            </p>
          </CardContent>
        </Card>
      )}
      {inbox.error && <p className="text-sm text-destructive">{inbox.error.message}</p>}

      {data && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">From</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.messages.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">
                      Nothing yet — emails show up here as soon as they arrive.
                    </TableCell>
                  </TableRow>
                )}
                {data.messages.map(m => {
                  const s = STATUS[m.status] ?? { label: m.status, tone: 'bg-slate-100 text-slate-600' };
                  return (
                    <TableRow
                      key={m.id}
                      className={cn(m.customerId && 'cursor-pointer')}
                      onClick={() => m.customerId && navigate(`/admin/customers/${m.customerId}`)}
                    >
                      <TableCell className="pl-4">
                        <p className="font-medium">{m.customerName ?? m.fromEmail}</p>
                        {m.customerName && <p className="text-xs text-muted-foreground">{m.fromEmail}</p>}
                      </TableCell>
                      <TableCell className="max-w-72 truncate text-sm">{m.subject ?? '—'}</TableCell>
                      <TableCell>
                        <Badge className={s.tone} title={m.error ?? undefined}>
                          {s.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right text-xs text-muted-foreground">{fmtDateTime(m.receivedAt)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
