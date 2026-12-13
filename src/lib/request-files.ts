/**
 * 2026-12-13: files on a staff bug / suggestion (Building together). A COPY of the server's
 * rule in `staff-requests/request-rules.util.ts` (itself the customer API's rule) — keep them
 * the same; the server checks again.
 */
export const MAX_REQUEST_FILES = 10
export const MAX_REQUEST_FILE_BYTES = 25 * 1024 * 1024

export const REQUEST_FILE_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.ppt', '.pptx', '.zip',
] as const

/** For the picker's `accept` (a convenience only — a drop or a paste never sees it). */
export const REQUEST_FILE_ACCEPT = REQUEST_FILE_EXTENSIONS.join(',')

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot).toLowerCase()
}

export type RequestFileProblem =
  | { kind: 'badType'; name: string }
  | { kind: 'tooBig'; name: string }
  | { kind: 'tooMany'; max: number }

/**
 * The files that may be added to the `already` there, and the first problem with the rest
 * (a refused type or size is skipped; past the cap the rest is dropped).
 */
export function acceptRequestFiles(
  picked: readonly File[],
  already: number,
): { files: File[]; problem: RequestFileProblem | null } {
  const files: File[] = []
  let problem: RequestFileProblem | null = null
  for (const f of picked) {
    if (!(REQUEST_FILE_EXTENSIONS as readonly string[]).includes(extensionOf(f.name))) {
      problem ??= { kind: 'badType', name: f.name }
      continue
    }
    if (f.size > MAX_REQUEST_FILE_BYTES) {
      problem ??= { kind: 'tooBig', name: f.name }
      continue
    }
    if (already + files.length >= MAX_REQUEST_FILES) {
      problem ??= { kind: 'tooMany', max: MAX_REQUEST_FILES }
      break
    }
    files.push(f)
  }
  return { files, problem }
}
