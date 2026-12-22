import { useCallback, useRef, useState, type CSSProperties } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FileDropOverlay } from './FileDropOverlay';
import { useDraggable } from '@/hooks/common/useDraggable';
import { useResizable } from '@/hooks/common/useResizable';
import { useFileDrop } from '@/hooks/common/useFileDrop';
import { slotRight } from './composer-layout';
import { cn } from '@/lib/utils';
import { useIsPhone } from '@/hooks/common/useIsPhone';
import type {
  ComposerActions,
  Draft,
} from '@/context/ComposerContext';
import { EmailComposerBody } from './EmailComposerBody';
import { InternalComposerBody } from './InternalComposerBody';

/**
 * One Gmail-style compose window, parked at the bottom-right until it is dragged.
 *
 * Deliberately NOT a `<Dialog>`: `DialogContent` hard-wires a blurred, click-to-close
 * backdrop that traps focus, which is exactly what made composing block the rest of
 * the app. Nothing here closes on Escape or an outside click — only Cancel, the ×,
 * or a successful send.
 *
 * `hidden` means "the user is on another page": the window is dropped from layout but
 * never unmounted, so its text, attachments and in-flight send are all still there
 * when they come back.
 */
export function DockedComposer({
  draft,
  hidden,
  slot,
  zIndex,
  actions,
}: {
  draft: Draft;
  /** Off its own page — `display:none`, still mounted. */
  hidden: boolean;
  /** Position in the row of parked windows; ignored once `draft.pos` is set. */
  slot: number;
  zIndex: number;
  actions: ComposerActions;
}) {
  const { close, setMinimized, setPos, setSize, setSending, raise, notifyInternalSent } =
    actions;
  const { id, minimized } = draft;
  const [dirty, setDirty] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // The region below the title bar — what a resize actually gives a height to.
  const bodyRef = useRef<HTMLDivElement>(null);

  // Stable per draft. The bodies take these as effect dependencies, so an inline
  // arrow would get a fresh identity on every provider render, re-run the effect,
  // set state, and loop.
  const handleClose = useCallback(() => close(id), [close, id]);
  const handleMinimize = useCallback(
    (on: boolean) => setMinimized(id, on),
    [setMinimized, id],
  );
  const handleSendingChange = useCallback(
    (on: boolean) => setSending(id, on),
    [setSending, id],
  );

  // The confirm is portaled to <body> by base-ui, *outside* this window, so hiding
  // the window would not hide the dialog: it is only rendered while visible. Drop the
  // pending confirm on the way out too, or returning to the company reopens a modal
  // the user has long since walked away from. Adjusted during render — the pattern
  // React prescribes for "reset state when a prop changes".
  const [wasHidden, setWasHidden] = useState(hidden);
  if (hidden !== wasHidden) {
    setWasHidden(hidden);
    if (hidden && confirmOpen) setConfirmOpen(false);
  }

  // Both anchors are always spelled so an imperative write during a drag and a later
  // React render touch the same four properties. The flash rides along as an
  // animation whose *name* changes with `attention` — a repeat of the same name
  // would not replay, and the className can't carry it because these classes are
  // rewritten on every hide/show.
  // Below `md` this stops being a window and becomes a full-screen sheet: a 390px
  // viewport has nothing to dock against, and dragging a window around a screen the
  // window already fills is not a gesture anyone wants. Read in JS rather than as a
  // `md:` class because the geometry below is an INLINE style, which no class can beat.
  const phone = useIsPhone();

  const style: CSSProperties = phone
    ? {
        zIndex,
        outline: '2px solid transparent',
        animation: draft.attention
          ? `${draft.attention % 2 ? 'composer-flash-a' : 'composer-flash-b'} 700ms ease-out`
          : undefined,
      }
    : {
    ...(draft.pos
      ? { left: draft.pos.x, top: draft.pos.y, right: 'auto', bottom: 'auto' }
      : { left: 'auto', top: 'auto', right: slotRight(slot), bottom: 0 }),
    zIndex,
    outline: '2px solid transparent',
    animation: draft.attention
      ? `${draft.attention % 2 ? 'composer-flash-a' : 'composer-flash-b'} 700ms ease-out`
      : undefined,
  };

  // A hand-set size is inline; the Tailwind width/height classes remain the
  // default for a window the user has never resized. Minimized ignores it: the
  // collapsed strip is a fixed width, and the size is remembered, not applied.
  const sized = !phone && !minimized ? draft.size : null;
  if (sized) style.width = sized.w;

  const drag = useDraggable({
    ref: rootRef,
    style: {
      left: style.left as number | 'auto',
      top: style.top as number | 'auto',
      right: style.right as number | 'auto',
      bottom: style.bottom as number | 'auto',
    },
    minimized,
    size: draft.size,
    onCommit: (pos) => setPos(id, pos),
  });

  const resize = useResizable({
    rootRef,
    bodyRef,
    onCommit: (size, pos) => setSize(id, size, pos),
  });

  // The drop target is this wrapper — the whole window body, so a file can be
  // dropped anywhere in it — but the attachment list lives in the composer body
  // below. The child registers its adder here rather than the state being lifted,
  // which would re-render the window on every keystroke in the editor.
  const addFilesRef = useRef<((incoming: File[]) => void) | null>(null);
  const registerAddFiles = useCallback((fn: (incoming: File[]) => void) => {
    addFilesRef.current = fn;
  }, []);
  // The body owns the saved draft's id, so the window asks IT to delete the draft
  // rather than holding the id itself. Same shape, same reason, as registerAddFiles.
  const discardRef = useRef<(() => void) | null>(null);
  const registerDiscard = useCallback((fn: () => void) => {
    discardRef.current = fn;
  }, []);
  // Closing KEEPS the draft, so the window has to be able to ask the body to write
  // what is outstanding before it unmounts.
  const parkRef = useRef<(() => void) | null>(null);
  const registerPark = useCallback((fn: () => void) => {
    parkRef.current = fn;
  }, []);

  // Both kinds: internal messages get the same drag-and-paste flow as email.
  // `useFileDrop` returns onPaste alongside the drag handlers, so gating this
  // would silently cost pasting a screenshot as well as dropping a file.
  const drop = useFileDrop({
    onFiles: (incoming) => addFilesRef.current?.(incoming),
  });

  /**
   * × KEEPS the draft. An email composer is already saved in the mailbox, so there is
   * nothing to confirm and nothing to lose — this is Gmail's behaviour, and the whole
   * point of having a Drafts folder.
   *
   * It used to open the confirm below, whose only outcomes were "keep writing" and
   * "discard" — so every close deleted the draft, including merely reopening one to
   * re-read it. That is the bug this file's Drafts support was reported broken over.
   *
   * The internal composer keeps the confirm: it has no autosave, so closing it really
   * does lose the message.
   */
  const requestClose = () => {
    if (draft.kind === 'email') {
      parkRef.current?.();
      handleClose();
      return;
    }
    if (dirty) setConfirmOpen(true);
    else handleClose();
  };

  // The only path that deletes: the trash button, then this confirm.
  const discardAndClose = () => {
    setConfirmOpen(false);
    discardRef.current?.();
    handleClose();
  };

  const body =
    draft.kind === 'email' ? (
      <EmailComposerBody
        registerAddFiles={registerAddFiles}
        companyId={draft.companyId}
        cloudLabel={draft.cloudLabel}
        signatureHtml={draft.signatureHtml}
        openDraft={draft.openDraft}
        onDirtyChange={setDirty}
        onSendingChange={handleSendingChange}
        onSent={handleClose}
        registerDiscard={registerDiscard}
        registerPark={registerPark}
        onRequestDiscard={() => setConfirmOpen(true)}
      />
    ) : (
      <InternalComposerBody
        registerAddFiles={registerAddFiles}
        onDirtyChange={setDirty}
        onSendingChange={handleSendingChange}
        onSent={() => {
          notifyInternalSent();
          handleClose();
        }}
      />
    );

  return (
    <>
      {/* No `overflow-hidden` on the root: RecipientAutocomplete's dropdown is
          `absolute top-full` rather than portaled, so a clipping ancestor eats it.
          The header rounds its own corners instead. */}
      <div
        ref={rootRef}
        style={style}
        onPointerDownCapture={() => raise(id)}
        className={cn(
          'pointer-events-auto flex flex-col border bg-background shadow-2xl',
          phone
            ? // A sheet: the whole viewport, minus nothing. `dvh` because a URL bar
              // would otherwise leave the Send button under the browser chrome.
              minimized
              ? 'fixed inset-x-0 bottom-0 rounded-t-lg'
              : 'fixed inset-0 h-dvh w-full rounded-none'
            : cn(
                'absolute rounded-t-lg max-w-[calc(100vw-3rem)]',
                minimized ? 'w-[17rem]' : 'w-[30rem]',
              ),
          // Dropped from layout, never unmounted — this is what makes walking to
          // another company and back give the draft back untouched.
          hidden && 'hidden',
        )}
      >
        {/* Resize grip. Top-left because a parked window sits against the
            bottom-right of the screen, so that is the only corner facing into the
            page. A <button> so the drag hook's `closest('button')` guard skips it
            and the title bar underneath never starts a move at the same time. */}
        {!minimized && !phone && (
          <button
            type="button"
            {...resize}
            aria-label="Resize"
            title="Drag to resize"
            className="absolute left-0 top-0 z-10 flex h-6 w-6 cursor-nwse-resize touch-none items-center justify-center rounded-tl-lg text-white/40 hover:text-white/90"
          >
            {/* Rotated so the arrows run top-left to bottom-right, matching the
                corner being dragged. */}
            <Maximize2 size={11} className="rotate-90" />
          </button>
        )}

        <div
          {...(phone ? {} : drag)}
          onDoubleClick={
            phone
              ? undefined
              : () => {
                  setPos(id, null);
                  setSize(id, null);
                }
          }
          title={phone ? undefined : 'Drag to move · double-click to dock'}
          className={cn(
            'flex select-none items-center gap-2 bg-slate-800 py-2 pr-3 text-white',
            phone
              ? cn('shrink-0 pl-3', minimized && 'rounded-t-lg')
              : 'cursor-move touch-none rounded-t-lg',
            // Room for the resize grip, which overlays this corner.
            phone ? '' : minimized ? 'pl-3' : 'pl-7',
          )}
        >
          <button
            type="button"
            onClick={() => handleMinimize(!minimized)}
            className="min-w-0 flex-1 text-left"
            title={minimized ? 'Expand' : 'Minimize'}
          >
            <div className="truncate text-sm font-medium">New message</div>
            {draft.kind === 'email' && draft.fromAddress && (
              // Which mailbox this sends from — several windows can be open at once
              // and it stays open while the user walks to another company, so it must
              // say who it is writing as.
              <div className="truncate text-[11px] text-slate-300">
                from {draft.fromAddress}
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleMinimize(!minimized)}
            aria-label={minimized ? 'Expand' : 'Minimize'}
            className="shrink-0 rounded p-1 hover:bg-white/10"
          >
            {minimized ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="shrink-0 rounded p-1 hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>

        {/* Hidden, never unmounted — rendering it conditionally would destroy the
            draft, which is the whole point of a window you can minimize. */}
        <div
          ref={bodyRef}
          {...drop.handlers}
          style={sized ? { height: sized.h } : undefined}
          className={cn(
            minimized && 'hidden',
            !minimized &&
              (phone
                ? // The sheet's body takes whatever the title bar leaves. A fixed
                  // height would either clip the Send row or leave dead space above
                  // the keyboard.
                  'relative flex min-h-0 flex-1 flex-col gap-3 p-3'
                : 'relative flex h-[min(32rem,calc(100vh-9rem))] flex-col gap-3 p-3'),
          )}
        >
          {body}
          {drop.isOver && <FileDropOverlay />}
        </div>
      </div>

      {!hidden && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>
                {draft.kind === 'email' ? 'Delete this draft?' : 'Discard this draft?'}
              </DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {draft.kind === 'email'
                ? 'It will be removed from your mailbox. Closing this window instead keeps it in Drafts.'
                : "Your message hasn't been sent and won't be saved."}
            </p>
            <DialogFooter className="gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
                Keep writing
              </Button>
              <Button size="sm" variant="destructive" onClick={discardAndClose}>
                {draft.kind === 'email' ? 'Delete' : 'Discard'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
