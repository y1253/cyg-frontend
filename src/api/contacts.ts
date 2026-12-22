import type { AxiosRequestConfig } from 'axios';
import { http, isHttpError } from './client';

export interface Contact {
  id: number;
  companyId: number;
  name: string;
  /** As somebody typed it. This is what to DISPLAY. */
  phone: string;
  /**
   * The same number normalised — what an inbound caller is matched against, and what to
   * DIAL or text. Null when the raw value could not be resolved, which is a contact that
   * can be read but never matched; the UI says so rather than hiding it.
   */
  phoneE164: string | null;
  email: string | null;
  note: string | null;
  /**
   * `OWNER` | `STORE` | `ACCOUNTANT` when this row mirrors a field on the company's
   * Details tab, else null for a hand-made one. A seeded row is overwritten on the next
   * Details save, so the UI marks it rather than letting an edit quietly disappear.
   */
  autoSource: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInput {
  name: string;
  phone: string;
  email?: string | null;
  note?: string | null;
}

/** The server's message (only the FIRST of an array), else `fallback`. */
async function call<T>(token: string, config: AxiosRequestConfig, fallback: string): Promise<T> {
  try {
    return await http<T>({ ...config, token, errorMessage: fallback });
  } catch (e) {
    if (!isHttpError(e)) throw e;
    const m = (e.body as { message?: unknown } | null)?.message;
    throw new Error((Array.isArray(m) ? (m[0] as string | undefined) : (m as string | undefined)) ?? fallback);
  }
}

const contacts = (id?: number) => (id === undefined ? '/api/contacts' : `/api/contacts/${id}`);

export function fetchContacts(
  token: string,
  companyId: number,
): Promise<Contact[]> {
  return call(token, { url: `/api/contacts/company/${companyId}` }, 'Failed to load contacts');
}

export function createContact(
  token: string,
  companyId: number,
  data: ContactInput,
): Promise<Contact> {
  return call(
    token,
    { method: 'POST', url: contacts(), data: { companyId, ...data } },
    'Failed to save contact',
  );
}

export function updateContact(
  token: string,
  id: number,
  data: Partial<ContactInput>,
): Promise<Contact> {
  return call(token, { method: 'PATCH', url: contacts(id), data }, 'Failed to save contact');
}

export async function deleteContact(token: string, id: number): Promise<void> {
  await call(token, { method: 'DELETE', url: contacts(id) }, 'Failed to delete contact');
}
