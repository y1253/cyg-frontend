/** What every docked composer body reports back to its window. */
export interface ComposerBodyProps {
  /** Reports whether there is anything worth confirming before a discard. */
  onDirtyChange: (dirty: boolean) => void;
  /** Reports an in-flight send, so navigating away can't close mid-upload. */
  onSendingChange: (sending: boolean) => void;
  onSent: () => void;
}
