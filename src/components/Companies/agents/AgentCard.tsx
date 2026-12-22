import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { approvalModeLabel, communicationBadge, type Agent } from '@/api/agents';
import { AgentAvatar } from './AgentAvatar';
import { LiveDot } from './LiveDot';

/**
 * step11: one agent in the list. The whole card opens it; edit and delete are small icon
 * buttons that never open it.
 */
export function AgentCard({
  agent: a,
  canEdit,
  onOpen,
  onEdit,
  onDelete,
}: {
  agent: Agent;
  canEdit: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  const isManager = a.role === 'MANAGER';
  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Open ${a.name}`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group cursor-pointer transition-shadow hover:shadow-md hover:ring-2 hover:ring-[#3BBFB4]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3BBFB4]"
    >
      <CardContent className="flex items-start gap-3 py-4">
        <AgentAvatar agent={a} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-medium">{a.name}</span>
            {canEdit && (
              <span className="ml-auto flex shrink-0 gap-0.5 opacity-60 group-hover:opacity-100">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${a.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit();
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${a.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete();
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {isManager
              ? 'Company manager — hands every task and message to the right agent.'
              : a.description || 'Works on this company.'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{approvalModeLabel(a.approvalMode)}</Badge>
            {communicationBadge(a.communicationMode) && (
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
                {communicationBadge(a.communicationMode)}
              </Badge>
            )}
            {a.aiProvider === 'CLAUDE' && (
              <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-800">
                Claude
              </Badge>
            )}
            {a.onBrowser && (
              <Badge className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-800">
                <LiveDot />
                On browser
              </Badge>
            )}
            {a.openTodos > 0 && (
              <Badge variant="secondary">
                {a.openTodos} open task{a.openTodos === 1 ? '' : 's'}
              </Badge>
            )}
            <ChevronRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
