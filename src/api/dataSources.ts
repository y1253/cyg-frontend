import { http } from './client';

/** step11: where a company's data lives (Details tab → "Where the data is"). */
export const DATA_SOURCE_KINDS = [
  'BOOKS',
  'INVOICES',
  'BANK',
  'PAYROLL',
  'DOCUMENTS',
  'OTHER',
] as const;
export type DataSourceKind = (typeof DATA_SOURCE_KINDS)[number];

export const DATA_SOURCE_KIND_LABEL: Record<DataSourceKind, string> = {
  BOOKS: 'Books',
  INVOICES: 'Invoices',
  BANK: 'Bank',
  PAYROLL: 'Payroll',
  DOCUMENTS: 'Documents',
  OTHER: 'Other',
};

export interface DataSource {
  id: number;
  kind: DataSourceKind;
  system: string;
  details: string | null;
  linkId: number | null;
  linkLabel: string | null;
  linkUrl: string | null;
  updatedAt: string;
}

export interface DataSourceInput {
  kind: DataSourceKind;
  system: string;
  details?: string;
  linkId?: number | null;
}

const base = (companyId: number) => `/api/companies/${companyId}/data-sources`;

export function fetchDataSources(token: string, companyId: number): Promise<DataSource[]> {
  return http({ url: base(companyId), token, errorMessage: 'Failed to load where the data is' });
}

export function createDataSource(
  token: string,
  companyId: number,
  input: DataSourceInput,
): Promise<DataSource[]> {
  return http({ method: 'POST', url: base(companyId), data: input, token, errorMessage: 'Failed to save' });
}

export function updateDataSource(
  token: string,
  companyId: number,
  id: number,
  input: Partial<DataSourceInput>,
): Promise<DataSource[]> {
  return http({
    method: 'PATCH',
    url: `${base(companyId)}/${id}`,
    data: input,
    token,
    errorMessage: 'Failed to save',
  });
}

export function deleteDataSource(
  token: string,
  companyId: number,
  id: number,
): Promise<DataSource[]> {
  return http({ method: 'DELETE', url: `${base(companyId)}/${id}`, token, errorMessage: 'Failed to delete' });
}
