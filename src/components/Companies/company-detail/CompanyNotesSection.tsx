import { useRef, useState } from 'react';
import { GripHorizontal, Pencil, Plus, StickyNote, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CompanyNote } from '@/api/notes';
import { DictateButton } from '@/components/Companies/DictateButton';
import { useCreateNote } from '@/hooks/companies/useCreateNote';
import { useDeleteNote } from '@/hooks/companies/useDeleteNote';
import { useNotes } from '@/hooks/companies/useNotes';
import { useUpdateNote } from '@/hooks/companies/useUpdateNote';

// ─── Company Notes section ────────────────────────────────────────────────────

interface CompanyNotesSectionProps {
  companyId: number;
  isAdmin: boolean;
  compact?: boolean;
}

export function CompanyNotesSection({
  companyId,
  isAdmin,
  compact = false,
}: CompanyNotesSectionProps) {
  const { data: notes = [] } = useNotes(companyId);
  const createNote = useCreateNote(companyId);
  const updateNote = useUpdateNote(companyId);
  const deleteNote = useDeleteNote(companyId);

  const [notesMaxH, setNotesMaxH] = useState(160);
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  function onDragStart(e: React.MouseEvent) {
    e.preventDefault();
    dragRef.current = { startY: e.clientY, startH: notesMaxH };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const delta = ev.clientY - dragRef.current.startY;
      setNotesMaxH(Math.min(320, Math.max(72, dragRef.current.startH + delta)));
    };
    const onUp = () => {
      dragRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function startAdd() { setAdding(true); setNewContent(''); }
  function cancelAdd() { setAdding(false); setNewContent(''); }

  function submitAdd() {
    const content = newContent.trim();
    if (!content) return;
    createNote.mutate({ companyId, content }, {
      onSuccess: () => { setAdding(false); setNewContent(''); },
    });
  }

  function startEdit(note: CompanyNote) {
    setEditingId(note.id);
    setEditContent(note.content);
  }

  function cancelEditNote() { setEditingId(null); setEditContent(''); }

  function submitEdit() {
    if (!editingId) return;
    const content = editContent.trim();
    if (!content) return;
    updateNote.mutate({ id: editingId, content }, {
      onSuccess: () => { setEditingId(null); setEditContent(''); },
    });
  }

  function confirmDelete(id: number) { setDeleteConfirmId(id); }

  function submitDelete() {
    if (!deleteConfirmId) return;
    deleteNote.mutate(deleteConfirmId, {
      onSuccess: () => setDeleteConfirmId(null),
    });
  }

  if (!isAdmin && notes.length === 0) return null;

  return (
    <div
      className={`rounded-lg border bg-amber-50/50 border-amber-200 ${
        compact ? 'mb-2 flex items-stretch overflow-hidden' : 'mb-4'
      }`}
    >
      {compact ? (
        <div className="flex items-center gap-1.5 shrink-0 px-3 border-r border-amber-200">
          <StickyNote size={13} className="text-amber-600" />
          <span className="text-xs font-semibold text-amber-900">Notes</span>
        </div>
      ) : (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-200">
          <span className="text-sm font-semibold text-amber-900">Notes</span>
          {isAdmin && !adding && (
            <button
              type="button"
              onClick={startAdd}
              className="flex items-center gap-1 text-xs text-amber-700 hover:text-amber-900 font-medium"
            >
              <Plus size={13} /> Add Note
            </button>
          )}
        </div>
      )}

      <div
        className={`divide-y divide-amber-100 overflow-y-auto notes-scroll ${compact ? 'flex-1 min-w-0' : ''}`}
        style={{ maxHeight: compact ? 72 : notesMaxH }}
      >
        {/* Add note form */}
        {adding && (
          <div className="px-4 py-3 flex flex-col gap-2">
            <textarea
              autoFocus
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              placeholder="Write a note…"
              rows={3}
              className="w-full text-sm rounded border border-amber-300 bg-white px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <div className="flex items-center gap-2">
              <Button size="sm" className="h-7 text-xs" onClick={submitAdd} disabled={createNote.isPending || !newContent.trim()}>
                Save
              </Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={cancelAdd}>
                Cancel
              </Button>
              {/* Plain text, so a space-join — there is no signature or quote to stay
                  above, which is what the rich-text composers need the helper for. */}
              <DictateButton
                disabled={createNote.isPending}
                onText={(text) =>
                  setNewContent((c) => (c.trim() ? `${c.trim()} ${text}` : text))
                }
              />
            </div>
          </div>
        )}

        {notes.length === 0 && !adding && (
          <p className={`text-xs text-amber-700/70 italic ${compact ? 'px-3 py-2' : 'px-4 py-3'}`}>No notes yet.</p>
        )}

        {notes.map(note => (
          <div key={note.id} className={compact ? 'px-3 py-2' : 'px-4 py-3'}>
            {editingId === note.id ? (
              <div className="flex flex-col gap-2">
                <textarea
                  autoFocus
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  rows={3}
                  className="w-full text-sm rounded border border-amber-300 bg-white px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
                <div className="flex items-center gap-2">
                  <Button size="sm" className="h-7 text-xs" onClick={submitEdit} disabled={updateNote.isPending || !editContent.trim()}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={cancelEditNote}>
                    Cancel
                  </Button>
                  <DictateButton
                    disabled={updateNote.isPending}
                    onText={(text) =>
                      setEditContent((c) => (c.trim() ? `${c.trim()} ${text}` : text))
                    }
                  />
                </div>
              </div>
            ) : deleteConfirmId === note.id ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-destructive flex-1">Delete this note?</span>
                <Button size="sm" variant="destructive" className="h-6 text-xs" onClick={submitDelete} disabled={deleteNote.isPending}>
                  Delete
                </Button>
                <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setDeleteConfirmId(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-amber-950 whitespace-pre-wrap break-words">{note.content}</p>
                  <p className="text-[11px] text-amber-600/70 mt-1">
                    {new Date(note.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    {note.updatedAt !== note.createdAt && ' · edited'}
                  </p>
                </div>
                {isAdmin && (
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(note)}
                      className="p-1 rounded text-amber-600 hover:text-amber-900 hover:bg-amber-100"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmDelete(note.id)}
                      className="p-1 rounded text-amber-600 hover:text-destructive hover:bg-red-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {!compact && (
        <div
          onMouseDown={onDragStart}
          className="flex items-center justify-center h-4 cursor-row-resize select-none border-t border-amber-100 hover:bg-amber-100/60 transition-colors rounded-b-lg"
        >
          <GripHorizontal size={14} className="text-amber-300" />
        </div>
      )}
    </div>
  );
}
