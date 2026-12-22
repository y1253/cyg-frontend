import { Button } from '@/components/ui/button';

// A toolbar button that runs a formatting command. mousedown-preventDefault
// stops the editor from losing its selection when the button is pressed.
// `active` highlights the button when that formatting is on at the caret.
export function ToolBtn({
  onRun,
  title,
  active,
  children,
}: {
  onRun: () => void;
  title: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-pressed={active}
      className={`h-7 w-7 ${active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onRun}
    >
      {children}
    </Button>
  );
}
