import type { ReactNode } from 'react';
import { Forward, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from './RichTextEditor';
import { AttachRow } from './AttachRow';
import { FileDropOverlay } from './FileDropOverlay';
import { UploadProgressBar } from './UploadProgressBar';
import { PolishButton } from './PolishButton';
import { PolishPanel } from './PolishPanel';
import { DictateButton } from './DictateButton';
import { appendToDraftBody, escapeHtml } from './message-utils';
import type { DraftPolish } from '@/hooks/ai/useDraftPolish';
import { useFileDrop } from '@/hooks/common/useFileDrop';

/**
 * The inline reply / forward form that opens below an open conversation, in both
 * the company Communications tab and the internal Messages tab.
 *
 * There were four near-identical copies of this (~90 lines each). They differ in
 * their recipient widgets — company mail addresses people by string, internal
 * messaging by user id, so `RecipientAutocomplete` and `UserAutocomplete` take
 * incompatible value types — which is why To/CC come in as **slots** rather than
 * as a union-typed prop. The type mismatch stays at the call site, where it is
 * already resolved, instead of leaking into here.
 *
 * The docked compose window is deliberately NOT built on this: it is a floating,
 * minimizable window with its own scroll regions and header, not a panel in a
 * document flow.
 *
 * The Google Chat / Teams reply box is not built on this either — it has no
 * To/CC/Subject at all, and carries a quote-in-reply chip instead.
 */
export function InlineComposerPanel({
  variant,
  formRef,
  subtitle,
  beforeFields,
  toField,
  ccField,
  bccField,
  onShowBcc,
  subject,
  onSubjectChange,
  subjectPlaceholder,
  body,
  onBodyChange,
  bodyPlaceholder,
  messageLabel,
  minHeight,
  maxHeight,
  files,
  setFiles,
  onPickFiles,
  onDropFiles,
  attachmentNotice,
  attachNotices,
  cloudLabel,
  uploadProgress,
  error,
  polish,
  polishContext,
  polishDraftPlain,
  onPolishAccept,
  onDiscard,
  draftStatus,
  sendLabel,
  sendDisabled,
  isSending,
  onSend,
  onCancel,
}: {
  variant: 'reply' | 'forward';
  /** Scrolled into view when the form opens. */
  formRef?: React.Ref<HTMLDivElement>;
  /** "Replying to X · date" — the form sits below dimmed later messages, so the
   *  target has to be named rather than left implied. */
  subtitle?: ReactNode;
  /** Slot between the header and To — the forward scope radios live here. */
  beforeFields?: ReactNode;
  toField: ReactNode;
  ccField: ReactNode;
  /** Rendered under CC once the user reveals it; omit to hide the row entirely. */
  bccField?: ReactNode;
  /** Shows the "Bcc" reveal link beside the CC label. */
  onShowBcc?: () => void;
  subject: string;
  onSubjectChange: (value: string) => void;
  subjectPlaceholder?: string;
  body: string;
  onBodyChange: (html: string) => void;
  bodyPlaceholder: string;
  /** Renders a label above the editor when set; the internal tab has none. */
  messageLabel?: string;
  minHeight: number;
  maxHeight?: number;
  files: File[];
  setFiles: React.Dispatch<React.SetStateAction<File[]>>;
  onPickFiles: (picked: FileList | File[] | null) => void;
  /** Opt-in drag-and-drop / paste-to-attach. Omitted by internal messaging,
   *  which keeps the button-only flow. */
  onDropFiles?: (files: File[]) => void;
  attachmentNotice: string | null;
  /** Extra warnings inside the attach block (hydration errors, size budgets). */
  attachNotices?: ReactNode;
  cloudLabel: string | null;
  uploadProgress?: number | null;
  error?: string | null;
  polish: DraftPolish;
  polishContext: string;
  /** The user's own prose, signature and quoted block already stripped. */
  polishDraftPlain: string;
  onPolishAccept: (polished: string) => void;
  /**
   * Delete the saved draft from the mailbox. Absent for surfaces with no provider
   * draft. Cancel deliberately does NOT do this — it closes and keeps, so that Cancel
   * and pressing Back mean the same thing.
   */
  onDiscard?: () => void;
  /** "Saving… / Saved to Drafts", rendered by the caller that owns the draft. */
  draftStatus?: ReactNode;
  sendLabel: string;
  sendDisabled: boolean;
  isSending: boolean;
  onSend: () => void;
  onCancel: () => void;
}) {
  const drop = useFileDrop({
    onFiles: (incoming) => onDropFiles?.(incoming),
    enabled: !!onDropFiles,
  });

  return (
    <div
      ref={formRef}
      {...drop.handlers}
      className="relative shrink-0 border rounded-md p-4 flex flex-col gap-3 bg-muted/10"
    >
      {drop.isOver && <FileDropOverlay />}
      <div className="flex flex-col gap-0.5">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {variant === 'forward' && <Forward size={13} />}
          {variant === 'forward' ? 'Forward' : 'Reply'}
        </p>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>

      {beforeFields}

      <div className="flex flex-col gap-1">
        <Label className="text-xs">To</Label>
        {toField}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <Label className="text-xs">CC</Label>
          {onShowBcc && (
            <button
              type="button"
              onClick={onShowBcc}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Bcc
            </button>
          )}
        </div>
        {ccField}
      </div>
      {bccField && (
        <div className="flex flex-col gap-1">
          <Label className="text-xs">BCC</Label>
          {bccField}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <Label className="text-xs">Subject</Label>
        <Input
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          placeholder={subjectPlaceholder}
        />
      </div>

      {messageLabel ? (
        <div className="flex flex-col gap-1">
          <Label className="text-xs">{messageLabel}</Label>
          <RichTextEditor
            html={body}
            onChange={onBodyChange}
            placeholder={bodyPlaceholder}
            minHeight={minHeight}
            maxHeight={maxHeight}
          />
        </div>
      ) : (
        <RichTextEditor
          html={body}
          onChange={onBodyChange}
          placeholder={bodyPlaceholder}
          minHeight={minHeight}
          maxHeight={maxHeight}
        />
      )}

      <AttachRow
        files={files}
        setFiles={setFiles}
        onPick={onPickFiles}
        notice={attachmentNotice}
        cloudLabel={cloudLabel}
      >
        {attachNotices}
      </AttachRow>

      {uploadProgress !== undefined && <UploadProgressBar progress={uploadProgress} />}
      {error && <p className="text-xs text-destructive">{error}</p>}

      <PolishPanel polish={polish} context={polishContext} onAccept={onPolishAccept} />

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={sendDisabled}
          onClick={onSend}
          className="bg-teal-600 hover:bg-teal-700 text-white gap-1"
        >
          <Send size={13} />
          {isSending ? 'Sending…' : sendLabel}
        </Button>
        <PolishButton
          polish={polish}
          draftPlain={polishDraftPlain}
          context={polishContext}
        />
        {/* ⚠️ `appendToDraftBody`, never a plain concatenation onto `body`.

            This is a reply or a forward, so `body` is seeded with the signature and, on a
            forward, the quoted original below it — appending to the end put what somebody
            had just spoken UNDER the sign-off, inside the quoted mail. The polish button
            beside this one already cut at `splitSignature`; the helper reuses that exact
            boundary so the two cannot disagree about where the draft ends.

            `RichTextEditor` only writes `html` into the DOM while UNFOCUSED, and clicking
            this is exactly that, so the caret is never yanked mid-typing. */}
        <DictateButton
          disabled={isSending}
          onText={(text) =>
            onBodyChange(appendToDraftBody(body, `<div>${escapeHtml(text)}</div>`))
          }
        />
        <Button size="sm" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        {/* Only rendered for surfaces that back their draft with the provider, so
            internal messages — which pass no onDiscard — are untouched. */}
        {onDiscard && (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1 text-muted-foreground hover:text-destructive"
            title="Delete draft"
            onClick={onDiscard}
          >
            <Trash2 size={13} />
          </Button>
        )}
        {draftStatus}
      </div>
    </div>
  );
}
