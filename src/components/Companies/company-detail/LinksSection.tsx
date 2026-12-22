import { useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Eye, EyeOff, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CompanyLink } from '@/api/links';
import { CopyButton } from '@/components/Companies/CopyButton';
import { DictateButton } from '@/components/Companies/DictateButton';
import { useCreateLink } from '@/hooks/companies/useCreateLink';
import { useDeleteLink } from '@/hooks/companies/useDeleteLink';
import { useLinks } from '@/hooks/companies/useLinks';
import { useReorderLinks } from '@/hooks/companies/useReorderLinks';
import { useUpdateLink } from '@/hooks/companies/useUpdateLink';
import { ConfirmDialog } from './ConfirmDialog';
import { LinkPasswordField } from './LinkPasswordField';
import { SortableLinkRow } from './SortableLinkRow';

// ─── Links section ───────────────────────────────────────────────────────────

interface LinksSectionProps {
  companyId: number;
}

export function LinksSection({ companyId }: LinksSectionProps) {
  const { data: links = [], isLoading } = useLinks(companyId);
  const createMutation = useCreateLink(companyId);
  const updateMutation = useUpdateLink(companyId);
  const deleteMutation = useDeleteLink(companyId);
  const reorderMutation = useReorderLinks(companyId);

  // A small distance threshold keeps a click on the handle from registering as a
  // zero-length drag; the keyboard sensor makes reordering reachable without a mouse.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = links.findIndex(l => l.id === active.id);
    const newIndex = links.findIndex(l => l.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderMutation.mutate(arrayMove(links, oldIndex, newIndex).map(l => l.id));
  }

  const [addOpen, setAddOpen] = useState(false);
  const [addLabel, setAddLabel] = useState('');
  const [addUrl, setAddUrl] = useState('');
  const [addUsername, setAddUsername] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addNote, setAddNote] = useState('');

  const [editId, setEditId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editNote, setEditNote] = useState('');

  const [deleteId, setDeleteId] = useState<number | null>(null);
  // Ids of links whose password is currently revealed (per-row eye toggle).
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  function toggleReveal(id: number) {
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function faviconUrl(url: string | null) {
    if (!url) return null;
    try {
      const domain = new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return null;
    }
  }

  function resetAdd() {
    setAddOpen(false);
    setAddLabel('');
    setAddUrl('');
    setAddUsername('');
    setAddPassword('');
    setAddNote('');
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    // URL is optional — a link row is often just a credential store.
    if (!addLabel) return;
    createMutation.mutate(
      {
        companyId,
        label: addLabel,
        url: addUrl.trim() || undefined,
        username: addUsername.trim() || undefined,
        password: addPassword || undefined,
        note: addNote.trim() || undefined,
      },
      { onSuccess: resetAdd },
    );
  }

  function openEdit(link: CompanyLink) {
    setEditId(link.id);
    setEditLabel(link.label);
    setEditUrl(link.url ?? '');
    setEditUsername(link.username ?? '');
    setEditPassword(link.password ?? '');
    setEditNote(link.note ?? '');
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    updateMutation.mutate(
      {
        id: editId,
        data: {
          label: editLabel,
          url: editUrl,
          username: editUsername.trim(),
          password: editPassword,
          note: editNote.trim(),
        },
      },
      { onSuccess: () => setEditId(null) },
    );
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading links…</p>;

  return (
    <div className="flex flex-col gap-3 max-w-3xl">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setAddOpen(v => !v)}>
          <Plus size={14} /> Add Link
        </Button>
      </div>

      {/* Inline add form */}
      {addOpen && (
        <form onSubmit={handleAdd} className="rounded-lg border bg-muted/30 p-4 flex flex-col gap-3">
          <p className="text-sm font-medium">New Link</p>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-link-label">Label</Label>
            <Input
              id="add-link-label"
              value={addLabel}
              onChange={e => setAddLabel(e.target.value)}
              placeholder="e.g. TD Bank"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-link-url">URL <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input
              id="add-link-url"
              value={addUrl}
              onChange={e => setAddUrl(e.target.value)}
              placeholder="https://..."
              maxLength={2048}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-link-username">Username <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input
              id="add-link-username"
              value={addUsername}
              onChange={e => setAddUsername(e.target.value)}
              placeholder="Optional"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-link-password">Password <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <LinkPasswordField id="add-link-password" value={addPassword} onChange={setAddPassword} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="add-link-note">Note <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Textarea
              id="add-link-note"
              value={addNote}
              onChange={e => setAddNote(e.target.value)}
              placeholder="Optional"
              rows={2}
            />
            <DictateButton
              onText={(text) =>
                setAddNote((c) => (c.trim() ? `${c.trim()} ${text}` : text))
              }
            />
          </div>
          {createMutation.isError && (
            <p className="text-xs text-destructive">
              {createMutation.error instanceof Error ? createMutation.error.message : 'Error'}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={resetAdd}>Cancel</Button>
            <Button type="submit" size="sm" disabled={!addLabel || createMutation.isPending}>
              {createMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      )}

      {/* Empty state */}
      {links.length === 0 && !addOpen && (
        <p className="text-sm text-muted-foreground">No links added yet.</p>
      )}

      {/* Links list — drag a row's grip handle to reorder. */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={links.map(l => l.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-3">
            {links.map(link => (
              <SortableLinkRow key={link.id} id={link.id} disabled={editId !== null}>
                {handle =>
                  editId === link.id ? (
            <form onSubmit={handleUpdate} className="rounded-lg border bg-muted/30 p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label>Label</Label>
                <Input value={editLabel} onChange={e => setEditLabel(e.target.value)} autoFocus />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>URL <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input value={editUrl} onChange={e => setEditUrl(e.target.value)} placeholder="https://..." maxLength={2048} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Username <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input value={editUsername} onChange={e => setEditUsername(e.target.value)} placeholder="Optional" autoComplete="off" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Password <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <LinkPasswordField id={`edit-link-password-${link.id}`} value={editPassword} onChange={setEditPassword} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Note <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Textarea value={editNote} onChange={e => setEditNote(e.target.value)} placeholder="Optional" rows={2} />
                <DictateButton
                  onText={(text) =>
                    setEditNote((c) => (c.trim() ? `${c.trim()} ${text}` : text))
                  }
                />
              </div>
              {updateMutation.isError && (
                <p className="text-xs text-destructive">
                  {updateMutation.error instanceof Error ? updateMutation.error.message : 'Error'}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditId(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="rounded-lg border bg-background px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center gap-3">
                {handle}
                {faviconUrl(link.url) && (
                  <img
                    src={faviconUrl(link.url)!}
                    alt=""
                    aria-hidden
                    className="w-5 h-5 shrink-0 rounded-sm object-contain"
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                  />
                )}
                {/* No URL — the row is just a credential store, so the label is
                    plain text rather than a link to nowhere. */}
                {link.url ? (
                  <a
                    href={link.url.startsWith('http') ? link.url : `https://${link.url}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-sm font-medium hover:underline flex items-center gap-1.5"
                  >
                    {link.label}
                    <ExternalLink size={12} className="text-muted-foreground" />
                  </a>
                ) : (
                  <span className="flex-1 text-sm font-medium">{link.label}</span>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Edit link"
                    onClick={() => openEdit(link)}
                    className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    title="Delete link"
                    onClick={() => setDeleteId(link.id)}
                    className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Credentials + note */}
              {(link.username || link.password || link.note) && (
                <div className="pl-8 flex flex-col gap-1.5 text-xs">
                  {/* The value spans take the free space so the trailing buttons
                      land at the right edge and line up across both rows. */}
                  {link.username && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground w-16 shrink-0">Username</span>
                      <span className="font-medium break-all flex-1 min-w-0">{link.username}</span>
                      <CopyButton value={link.username} label="Copy username" />
                    </div>
                  )}
                  {link.password && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground w-16 shrink-0">Password</span>
                      <span className="font-medium font-mono break-all flex-1 min-w-0">
                        {revealed.has(link.id) ? link.password : '••••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleReveal(link.id)}
                        className="shrink-0 flex items-center justify-center rounded text-muted-foreground hover:text-foreground transition-colors"
                        aria-label={revealed.has(link.id) ? 'Hide password' : 'Show password'}
                      >
                        {revealed.has(link.id) ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      {/* Copies the real password even while it is masked — the
                          server hands it over decrypted, so it's already here. */}
                      <CopyButton value={link.password} label="Copy password" />
                    </div>
                  )}
                  {link.note && (
                    <div className="flex items-start gap-2">
                      <span className="text-muted-foreground w-16 shrink-0">Note</span>
                      <span className="whitespace-pre-wrap break-words">{link.note}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
                  )
                }
              </SortableLinkRow>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Delete confirm dialog */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={open => { if (!open) setDeleteId(null); }}
        title="Delete Link"
        confirmLabel={deleteMutation.isPending ? 'Deleting…' : 'Delete'}
        pending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteId !== null) {
            deleteMutation.mutate(deleteId, { onSuccess: () => setDeleteId(null) });
          }
        }}
      >
        Delete <span className="font-medium text-foreground">
          {links.find(l => l.id === deleteId)?.label}
        </span>?
      </ConfirmDialog>
    </div>
  );
}
