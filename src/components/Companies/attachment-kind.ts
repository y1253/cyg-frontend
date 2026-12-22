export type AttachmentKind = 'image' | 'audio' | 'video' | 'pdf' | 'sheet' | 'other';

const EXT_KINDS: Record<string, AttachmentKind> = {
  // image
  jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image',
  bmp: 'image', heic: 'image', heif: 'image', svg: 'image',
  // audio
  mp3: 'audio', m4a: 'audio', wav: 'audio', ogg: 'audio', oga: 'audio',
  opus: 'audio', amr: 'audio', aac: 'audio', flac: 'audio', weba: 'audio',
  // video
  mp4: 'video', mov: 'video', m4v: 'video', webm: 'video', avi: 'video',
  mkv: 'video', '3gp': 'video',
  // pdf
  pdf: 'pdf',
  // spreadsheets (request #12) — old binary .xls stays a download card: the
  // preview's reader (exceljs) cannot parse it.
  xlsx: 'sheet', xlsm: 'sheet', csv: 'sheet',
};

const SHEET_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel.sheet.macroenabled.12',
  'text/csv',
  'application/csv',
]);

// MIME types that carry no information — always defer to the filename extension.
const GENERIC_MIMES = new Set([
  '',
  'application/octet-stream',
  'binary/octet-stream',
  'application/download',
  'application/force-download',
]);

// Resolve what to render from the MIME type first, then fall back to the filename
// extension when the MIME is generic (e.g. voice attachments often arrive as
// application/octet-stream, which would otherwise never enter the audio player).
// Gmail's MIME strings are messy: they can carry parameters (`audio/mpeg; name="x"`),
// arrive uppercased, or be absent entirely on `noname` parts — normalize before
// matching, and only treat a filename tail as an extension when there is a real dot.
export function resolveKind(mimeType: string, filename: string): AttachmentKind {
  const mime = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  if (!GENERIC_MIMES.has(mime)) {
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    if (mime === 'application/pdf' || mime === 'application/x-pdf') return 'pdf';
    if (SHEET_MIMES.has(mime)) return 'sheet';
  }
  const name = filename ?? '';
  const dot = name.lastIndexOf('.');
  // `dot > 0` — a leading-dot name like ".bashrc" has no extension.
  const ext = dot > 0 ? name.slice(dot + 1).trim().toLowerCase() : '';
  return EXT_KINDS[ext] ?? 'other';
}
