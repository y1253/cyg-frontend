import { http } from './client';

const API = '/api';

/**
 * Mirrors `EffectiveEmailSignature` on the server.
 *
 * `signatureHtml: ''` means "send no signature" and `signatureImageId: 0` means "no logo".
 * Both are VALUES, not absences — which is why every read of them uses `??` and never `||`.
 */
export interface EffectiveEmailSignature {
  signatureHtml: string;
  signatureImageId: number;
  /** Logo width in px, 40–600. */
  logoWidth: number;
  /** `token` = wherever `{logo}` is typed; the rest place it automatically. */
  logoPosition: LogoPosition;
  /** Vertical beside the text, horizontal above/below it. */
  logoAlign: LogoAlign;
  /** px between the logo and the text. */
  logoGap: number;
}

/** Mirrors `LOGO_POSITIONS` / `LOGO_ALIGNS` in the server's `email-signature.util.ts`. */
export type LogoPosition = 'token' | 'left' | 'right' | 'above' | 'below';
export type LogoAlign = 'start' | 'center' | 'end';

/** The four layout fields, which the per-company card overrides as one group. */
export type LogoLayoutFields = Pick<
  EffectiveEmailSignature,
  'logoWidth' | 'logoPosition' | 'logoAlign' | 'logoGap'
>;
export const LOGO_LAYOUT_KEYS = [
  'logoWidth',
  'logoPosition',
  'logoAlign',
  'logoGap',
] as const satisfies readonly (keyof LogoLayoutFields)[];
export const LOGO_WIDTH_MIN = 40;
export const LOGO_WIDTH_MAX = 600;
export const LOGO_GAP_MAX = 60;

/** `null` on a field means "inherit the global default". */
export type EmailSignatureOverrides = {
  [K in keyof EffectiveEmailSignature]: EffectiveEmailSignature[K] | null;
};

export type SignatureSource = Record<
  keyof EffectiveEmailSignature,
  'company' | 'default'
>;

export interface Placeholder {
  token: string;
  label: string;
  key: string;
  example: string;
}

export interface SignatureDefaultsResponse {
  defaults: EffectiveEmailSignature & { id: number; singleton: string };
  placeholders: Placeholder[];
}

export interface CompanyEmailSignatureView {
  companyId: number;
  companyName: string;
  overrides: EmailSignatureOverrides;
  effective: EffectiveEmailSignature;
  source: SignatureSource;
  defaults: EffectiveEmailSignature;
  placeholders: Placeholder[];
  previewHtml: string;
}

export interface SignatureImage {
  id: number;
  name: string;
  filename: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
  /** Absolute and UNAUTHENTICATED — the same URL that goes into an email. */
  url: string;
  /**
   * `null` = a firm-wide logo from the admin library; a number = private to that company.
   *
   * Drives the "Only here" badge and, more importantly, whether the tile offers a delete —
   * a company may USE a firm-wide logo but never edit one.
   */
  companyId: number | null;
}

// ── Settings ────────────────────────────────────────────────────────────────

export async function fetchSignatureDefaults(
  token: string,
): Promise<SignatureDefaultsResponse> {
  return http<SignatureDefaultsResponse>({
    method: 'GET',
    url: `${API}/email-signature/defaults`,
    token,
    errorMessage: 'Failed to load the signature defaults',
  });
}

export async function updateSignatureDefaults(
  token: string,
  data: Partial<EffectiveEmailSignature>,
): Promise<SignatureDefaultsResponse> {
  return http<SignatureDefaultsResponse>({
    method: 'PATCH',
    url: `${API}/email-signature/defaults`,
    data,
    token,
    errorMessage: 'Failed to save the signature defaults',
  });
}

export async function fetchCompanySignature(
  token: string,
  companyId: number,
): Promise<CompanyEmailSignatureView> {
  return http<CompanyEmailSignatureView>({
    method: 'GET',
    url: `${API}/email-signature/companies/${companyId}`,
    token,
    errorMessage: 'Failed to load this company’s signature',
  });
}

/**
 * **Send `null` to clear an override**; omit a key to leave it untouched.
 *
 * The server distinguishes the two with `hasOwnProperty`, so `JSON.stringify` dropping
 * `undefined` is exactly the behaviour we want.
 */
export async function updateCompanySignature(
  token: string,
  companyId: number,
  data: Partial<EmailSignatureOverrides>,
): Promise<CompanyEmailSignatureView> {
  return http<CompanyEmailSignatureView>({
    method: 'PATCH',
    url: `${API}/email-signature/companies/${companyId}`,
    data,
    token,
    errorMessage: 'Failed to save this company’s signature',
  });
}

export async function resetCompanySignature(
  token: string,
  companyId: number,
): Promise<CompanyEmailSignatureView> {
  return http<CompanyEmailSignatureView>({
    method: 'POST',
    url: `${API}/email-signature/companies/${companyId}/reset`,
    token,
    errorMessage: 'Failed to reset this company’s signature',
  });
}

export async function previewSignature(
  token: string,
  body: {
    template: string;
    companyId?: number;
    signatureImageId?: number;
  } & Partial<LogoLayoutFields>,
): Promise<{ html: string }> {
  return http<{ html: string }>({
    method: 'POST',
    url: `${API}/email-signature/preview`,
    data: body,
    token,
    errorMessage: 'Failed to render the preview',
  });
}

// ── The logo library ────────────────────────────────────────────────────────
//
// Two scopes, four operations each. The firm-wide functions hit `/signature-images`
// (ADMIN, the /admin/company-settings library, and the source of the DEFAULT signature's
// logo); the company ones hit `/signature-images/companies/:id` (ADMIN+MANAGER, private to
// that company). The server keeps them apart — a company's list is firm-wide PLUS its own,
// while the firm-wide list is firm-wide ONLY.

export async function fetchSignatureImages(
  token: string,
): Promise<SignatureImage[]> {
  return http<SignatureImage[]>({
    method: 'GET',
    url: `${API}/signature-images`,
    token,
    errorMessage: 'Failed to load the logo library',
  });
}

/** The firm-wide logos PLUS this company's own — everything its picker may offer. */
export async function fetchCompanySignatureImages(
  token: string,
  companyId: number,
): Promise<SignatureImage[]> {
  return http<SignatureImage[]>({
    method: 'GET',
    url: `${API}/signature-images/companies/${companyId}`,
    token,
    errorMessage: 'Failed to load the logo library',
  });
}

/**
 * The one upload primitive, shared by both scopes.
 *
 * XHR rather than fetch, so `upload.onprogress` can drive a bar — the same reason
 * `uploadPhoneAudio` is shaped this way. Content-Type is deliberately NOT set: the browser
 * must set it so the multipart boundary is included.
 *
 * It is factored out rather than copied because the 413-is-nginx branch and the
 * no-Content-Type rule are exactly the things that would drift between two copies.
 */
// XHR, not axios: `upload.onprogress` drives the progress bar.
function postImageForm(
  token: string,
  url: string,
  file: File,
  name: string,
  onProgress?: (fraction: number) => void,
): Promise<SignatureImage> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('name', name);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as SignatureImage);
        } catch {
          reject(new Error('The server returned an unreadable response'));
        }
        return;
      }
      // 413 is nginx, not our handler, so it has no JSON body to unwrap.
      if (xhr.status === 413) {
        reject(new Error('That file is too large. The limit is 5 MB.'));
        return;
      }
      let message = 'Upload failed';
      try {
        const body = JSON.parse(xhr.responseText) as {
          message?: string | string[];
        };
        message = Array.isArray(body.message)
          ? body.message.join(', ')
          : (body.message ?? message);
      } catch {
        // non-JSON error body — keep the generic message
      }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.onabort = () => reject(new Error('Upload cancelled'));
    xhr.send(form);
  });
}

/** Upload into the firm-wide library. ADMIN only, server-side. */
export function uploadSignatureImage(
  token: string,
  file: File,
  name: string,
  onProgress?: (fraction: number) => void,
): Promise<SignatureImage> {
  return postImageForm(token, `${API}/signature-images`, file, name, onProgress);
}

/** Upload a logo that belongs to ONE company. ADMIN or MANAGER. */
export function uploadCompanySignatureImage(
  token: string,
  companyId: number,
  file: File,
  name: string,
  onProgress?: (fraction: number) => void,
): Promise<SignatureImage> {
  return postImageForm(
    token,
    `${API}/signature-images/companies/${companyId}`,
    file,
    name,
    onProgress,
  );
}

export async function renameSignatureImage(
  token: string,
  id: number,
  name: string,
): Promise<SignatureImage> {
  return http<SignatureImage>({
    method: 'PATCH',
    url: `${API}/signature-images/${id}`,
    data: { name },
    token,
    errorMessage: 'Failed to rename the logo',
  });
}

/** Rename one of this company's OWN logos. A firm-wide id 404s here, by design. */
export async function renameCompanySignatureImage(
  token: string,
  companyId: number,
  id: number,
  name: string,
): Promise<SignatureImage> {
  return http<SignatureImage>({
    method: 'PATCH',
    url: `${API}/signature-images/companies/${companyId}/${id}`,
    data: { name },
    token,
    errorMessage: 'Failed to rename the logo',
  });
}

export async function deleteSignatureImage(
  token: string,
  id: number,
): Promise<void> {
  await http({
    method: 'DELETE',
    url: `${API}/signature-images/${id}`,
    token,
    errorMessage: 'Failed to remove the logo',
  });
}

/** Delete one of this company's OWN logos. A firm-wide id 404s here, by design. */
export async function deleteCompanySignatureImage(
  token: string,
  companyId: number,
  id: number,
): Promise<void> {
  await http({
    method: 'DELETE',
    url: `${API}/signature-images/companies/${companyId}/${id}`,
    token,
    errorMessage: 'Failed to remove the logo',
  });
}
