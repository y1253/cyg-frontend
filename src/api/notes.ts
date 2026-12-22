import { APIClient, http } from './client';

export interface CompanyNote {
  id: number;
  companyId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

const notes = new APIClient<CompanyNote>('/api/notes');

export function fetchNotes(token: string, companyId: number): Promise<CompanyNote[]> {
  return http<CompanyNote[]>({
    url: `/api/notes/company/${companyId}`,
    token,
    errorMessage: 'Failed to fetch notes',
    serverMessage: false,
  });
}

export function createNote(
  token: string,
  data: { companyId: number; content: string },
): Promise<CompanyNote> {
  return notes.post(data, { token, errorMessage: 'Failed to create note' });
}

export function updateNote(
  token: string,
  id: number,
  data: { content: string },
): Promise<CompanyNote> {
  return notes.patch(id, data, { token, errorMessage: 'Failed to update note' });
}

export function deleteNote(token: string, id: number): Promise<void> {
  return notes.delete(id, { token, errorMessage: 'Failed to delete note' });
}
