import { Bot, Crown } from 'lucide-react';
import type { Agent } from '@/api/agents';
import { cn } from '@/lib/utils';
import { LiveDot } from './LiveDot';

/** The agent's round avatar: a crown for the company manager, a bot for a worker. */
export function AgentAvatar({ agent, size = 'md' }: { agent: Agent; size?: 'md' | 'lg' }) {
  const isManager = agent.role === 'MANAGER';
  const Icon = isManager ? Crown : Bot;
  return (
    <span
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-full',
        size === 'lg' ? 'size-11' : 'size-10',
        isManager ? 'bg-amber-50 text-amber-600' : 'bg-[#3BBFB4]/15 text-teal-700',
      )}
    >
      <Icon className={size === 'lg' ? 'size-6' : 'size-5'} />
      {agent.onBrowser && (
        <LiveDot className="absolute -right-0.5 -top-0.5 ring-2 ring-background rounded-full" />
      )}
    </span>
  );
}
