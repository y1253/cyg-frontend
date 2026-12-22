import {
  AlertTriangle,
  Bot,
  Lightbulb,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import type { AiAction, AiChannel, CustomerAi } from '@/api/aiRules';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { fmtDateTime } from '@/components/Customers/customer-format';

const CHANNEL: Record<AiChannel, { label: string; icon: React.ReactNode; className: string }> = {
  BOT: { label: 'Bot', icon: <Bot size={11} />, className: 'border-indigo-200 text-indigo-700' },
  SMS: { label: 'Text', icon: <MessageSquareText size={11} />, className: 'border-sky-200 text-sky-700' },
  WHATSAPP: { label: 'WhatsApp', icon: <MessageCircle size={11} />, className: 'border-emerald-200 text-emerald-700' },
  EMAIL: { label: 'Email', icon: <Mail size={11} />, className: 'border-amber-200 text-amber-700' },
  VOICE: { label: 'Phone', icon: <Phone size={11} />, className: 'border-violet-200 text-violet-700' },
};

const ESCALATION_LABEL: Record<string, string> = {
  RUNNING: 'checking…',
  FIXED: 'fixed',
  NOT_AN_ISSUE: 'no mistake found',
  UNSURE: 'unsure',
  FAILED: 'check failed',
};

interface MessageRowProps {
  m: CustomerAi['messages'][number];
}

export function MessageRow({ m }: MessageRowProps) {
  const channel = CHANNEL[m.channel] ?? CHANNEL.BOT;
  const assistant = m.role === 'ASSISTANT';
  const actions = Array.isArray(m.actions) ? (m.actions as AiAction[]) : [];
  return (
    <li className={cn('rounded-lg border px-3 py-2', assistant ? 'bg-indigo-50/50' : 'bg-white')}>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{assistant ? 'Assistant' : 'Customer'}</span>
        <Badge variant="outline" className={cn('gap-1 px-1.5 py-0 text-[10px]', channel.className)}>
          {channel.icon}
          {channel.label}
        </Badge>
        <span>{m.companyName ?? 'Personal book'}</span>
        <span className="ml-auto">{fmtDateTime(m.createdAt)}</span>
      </div>
      <p className="text-sm whitespace-pre-wrap">{m.text}</p>
      {m.escalation && (
        <p className="mt-1.5 flex items-start gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs text-indigo-800">
          <ShieldAlert size={12} className="mt-px shrink-0" />
          <span>
            Reported a mistake — strong AI: {ESCALATION_LABEL[m.escalation.verdict] ?? m.escalation.verdict.toLowerCase()}
            {m.escalation.summary && `. ${m.escalation.summary}`}
          </span>
        </p>
      )}
      {m.featureRequest && (
        <p className="mt-1.5 flex items-start gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-xs text-indigo-800">
          <Lightbulb size={12} className="mt-px shrink-0" />
          <span>
            Asked for a new feature: {m.featureRequest.summary} ({m.featureRequest.status.toLowerCase()})
          </span>
        </p>
      )}
      {m.warning && (
        <p className="mt-1.5 flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">
          <AlertTriangle size={12} className="mt-px shrink-0" />
          {m.warning}
        </p>
      )}
      {actions.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-0.5 text-xs text-muted-foreground">
          {actions.map((a, i) => (
            <li key={i} className={cn(a.ok === false && 'text-destructive')}>
              • {a.summary ?? a.tool ?? 'action'}
              {a.ok === false && ' (failed)'}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
