import { APIClient, http } from './client';

export interface CompanyLink {
  id: number;
  companyId: number;
  label: string;
  // Null when the row is only a credential store — render the label as plain text
  // rather than an anchor, and skip the favicon.
  url: string | null;
  username: string | null;
  // Returned already DECRYPTED (plaintext) for the eye-reveal toggle. Any
  // authenticated user may view it. Sent back encrypted server-side on write.
  password: string | null;
  note: string | null;
  sortOrder: number;
}

const links = new APIClient<CompanyLink>('/api/links');

export function fetchLinks(token: string, companyId: number): Promise<CompanyLink[]> {
  return http({
    url: `/api/links/company/${companyId}`,
    token,
    errorMessage: 'Failed to fetch links',
    serverMessage: false,
  });
}

export function createLink(
  token: string,
  data: {
    companyId: number;
    label: string;
    url?: string;
    username?: string;
    password?: string;
    note?: string;
  },
): Promise<CompanyLink> {
  return links.post(data, { token, errorMessage: 'Failed to create link' });
}

export function updateLink(
  token: string,
  id: number,
  data: {
    label?: string;
    url?: string;
    username?: string;
    password?: string;
    note?: string;
  },
): Promise<CompanyLink> {
  return links.patch(id, data, { token, errorMessage: 'Failed to update link' });
}

/** Persist a drag-reorder. `ids` is the company's links in their new order. */
export function reorderLinks(
  token: string,
  companyId: number,
  ids: number[],
): Promise<CompanyLink[]> {
  return http({
    method: 'PATCH',
    url: '/api/links/reorder',
    data: { companyId, ids },
    token,
    errorMessage: 'Failed to reorder links',
  });
}

export function deleteLink(token: string, id: number): Promise<void> {
  return links.delete(id, { token, errorMessage: 'Failed to delete link' });
}
