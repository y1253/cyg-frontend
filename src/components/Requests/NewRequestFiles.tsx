import { useState } from 'react';
import { acceptRequestFiles } from '@/lib/request-files';
import { AddFilesButton } from './AddFilesButton';
import { FileChip } from './FileChip';
import { dropProps, problemText } from './request-files-utils';

interface NewRequestFilesProps {
  files: File[];
  onChange: (files: File[]) => void;
}

/** The files picked in "Describe it", sent with the request (picker, drop, or a paste in the form). */
export function NewRequestFiles({ files, onChange }: NewRequestFilesProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const add = (picked: File[]) => {
    const r = acceptRequestFiles(picked, files.length);
    setProblem(problemText(r.problem));
    if (r.files.length) onChange([...files, ...r.files]);
  };
  return (
    <div {...dropProps(add)} className="grid gap-1.5 rounded-lg border border-dashed px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <AddFilesButton onPick={add} />
        <span className="text-xs text-muted-foreground">
          Pictures, PDF, Word, Excel and other documents — up to 10 files, 25 MB each.
        </span>
      </div>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <FileChip
              key={`${f.name}-${i}`}
              name={f.name}
              mime={f.type}
              size={f.size}
              onRemove={() => {
                setProblem(null);
                onChange(files.filter((_, j) => j !== i));
              }}
            />
          ))}
        </div>
      )}
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </div>
  );
}
