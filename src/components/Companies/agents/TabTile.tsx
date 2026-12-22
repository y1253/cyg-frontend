import { Globe, LayoutGrid, Maximize2, MousePointerClick } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { AgentBrowserStream, LiveTab } from '@/hooks/agents/useAgentBrowserStream';
import { cn } from '@/lib/utils';
import { RemoteScreen } from './RemoteScreen';

/** One tab: its name, run, address, the Control button — and the live picture. */
export function TabTile({
  tab,
  stream,
  big,
  fit = false,
  someoneElse,
  onOpen,
  onEqual,
}: {
  tab: LiveTab;
  stream: AgentBrowserStream;
  big: boolean;
  /** step11.md: full screen — the picture is kept within the screen's height. */
  fit?: boolean;
  someoneElse: boolean;
  /** Make this tab the big one. */
  onOpen?: () => void;
  /** step11.md: the big tab — back to all tabs the same size. */
  onEqual?: () => void;
}) {
  const driving = stream.mine === tab.pageId && stream.onBrowser;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5 text-xs">
        <Badge variant="secondary" className="shrink-0 px-1.5 py-0">
          {tab.name}
        </Badge>
        <span className="min-w-0 truncate text-muted-foreground" title={tab.run}>
          {tab.run}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          {someoneElse ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
              {tab.controlledBy} is in control
            </span>
          ) : (
            <Button
              variant={driving ? 'default' : 'outline'}
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => stream.input.setControl(tab.pageId, !driving)}
            >
              <MousePointerClick className="mr-1 size-3" />
              {driving ? 'Stop control' : 'Control'}
            </Button>
          )}
          {onOpen && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5"
              onClick={onOpen}
              title="Make this tab bigger"
            >
              <Maximize2 className="size-3" />
            </Button>
          )}
          {onEqual && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5"
              onClick={onEqual}
              title="All tabs the same size"
            >
              <LayoutGrid className="size-3" />
            </Button>
          )}
        </div>
      </div>
      {tab.url && (
        <span className="flex min-w-0 items-center gap-1 truncate rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          <Globe className="size-3 shrink-0" />
          <span className="truncate">{tab.url}</span>
        </span>
      )}
      <div className={cn(fit && 'mx-auto w-full max-w-[calc((100dvh-9rem)*1.4222)]')}>
        <RemoteScreen
          pageId={tab.pageId}
          stream={stream}
          driving={driving}
          hasFrame={stream.framed.has(tab.pageId)}
          onBrowser={stream.onBrowser}
          label={`The agent's browser — ${tab.name}`}
          onPick={onOpen}
          className={cn(!big && onOpen && !driving && 'cursor-zoom-in')}
        />
      </div>
    </div>
  );
}
