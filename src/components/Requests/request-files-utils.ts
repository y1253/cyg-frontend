import type { DragEvent } from 'react';
import type { RequestFileProblem } from '@/lib/request-files';

/** The sentence for what was refused. */
export function problemText(p: RequestFileProblem | null): string | null {
  if (!p) return null;
  if (p.kind === 'tooMany') return `A request can have up to ${p.max} files.`;
  if (p.kind === 'tooBig') return `“${p.name}” is larger than 25 MB.`;
  return `“${p.name}” can't be added. Attach a picture, a PDF, a Word, Excel, PowerPoint, CSV or text file, or a ZIP.`;
}

/** Files dropped onto an element, ready for `acceptRequestFiles`. */
export function dropProps(onFiles: (files: File[]) => void) {
  return {
    onDragOver: (e: DragEvent) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault();
    },
    onDrop: (e: DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      onFiles(Array.from(e.dataTransfer.files));
    },
  };
}
