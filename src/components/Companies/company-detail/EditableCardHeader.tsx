import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardHeader, CardTitle } from '@/components/ui/card';

// ─── Editable card header ─────────────────────────────────────────────────────

interface EditableCardHeaderProps {
  title: string;
  editing: boolean;
  saving: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  error?: string | null;
}

export function EditableCardHeader({
  title,
  editing,
  saving,
  onEdit,
  onSave,
  onCancel,
  error,
}: EditableCardHeaderProps) {
  return (
    <CardHeader className="pb-3 flex-row items-center justify-between">
      <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      {editing ? (
        <div className="flex items-center gap-2">
          {error && <span className="text-xs text-destructive">{error}</span>}
          <Button size="sm" variant="ghost" className="h-7 text-xs px-2" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button size="sm" className="h-7 text-xs px-3" onClick={onSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onEdit}
          className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <Pencil size={13} />
        </button>
      )}
    </CardHeader>
  );
}
