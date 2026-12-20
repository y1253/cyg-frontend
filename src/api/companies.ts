import { fetchWithAuth } from './client';

const API = '/api';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Registration moved to the customer site (cygfinance.com/dashboard/register), which
// talks to this server's `/registrations` routes with a CUSTOMER token (step2,
// 2026-10-15). The staff app has no registration form any more.

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface AssignedUser {
  id: number;
  name: string;
  email: string;
}

/** "Dana", "Dana, Avi", "Dana, Avi +2" — for one-line places like a dashboard row. */
export function assigneeNames(users: AssignedUser[], max = 2): string {
  const shown = users.slice(0, max).map((u) => u.name).join(', ');
  return users.length > max ? `${shown} +${users.length - max}` : shown;
}

// ─── Company list ─────────────────────────────────────────────────────────────

export interface CompanySummary {
  id: number;
  businessName: string;
  supportNumber: string | null;
  country: string | null;
  status: boolean;
  createdAt: string;
  /** True for the caller's own internal "Cyg Finance" workspace, never a client company. */
  isInternal: boolean;
  /** The first assignee — kept for older readers; use `assignedUsers`. */
  assignedUser: AssignedUser | null;
  /** Every user assigned to the company, oldest assignment first. */
  assignedUsers: AssignedUser[];
  totalTodos: number;
  urgentTodos: number;
  overdueTodos: number;
  importantTodos: number;
}

export async function fetchCompanies(token: string): Promise<CompanySummary[]> {
  const res = await fetchWithAuth(token, `${API}/companies`, { headers: JSON_HEADERS });
  if (!res.ok) throw new Error('Failed to fetch companies');
  return res.json() as Promise<CompanySummary[]>;
}

// ─── Company detail ───────────────────────────────────────────────────────────

export interface TodoItem {
  id: number;
  scheduleId: number | null;
  dueDate: string | null;
  resolved: boolean;
  resolvedAt: string | null;
  snoozedUntil: string | null;
  task: { id: number; title: string; description: string | null; isSnoozable: boolean; orderNumber: number | null };
  /** step12: the AI agent working on it (or that did it). */
  assignedAgent?: { id: number; name: string } | null;
}

export interface CompanyDetail {
  id: number;
  businessName: string;
  /** True for the caller's own internal "Cyg Finance" workspace, never a client company. */
  isInternal: boolean;
  supportNumber: string | null;
  country: string | null;
  qbPlan: string | null;
  businessType: string | null;
  companyType: string | null;
  companyActivity: string | null;
  status: boolean;
  /** "Should we track open (unpaid) bills?" — null = not answered. */
  trackOpenBills: boolean | null;
  /** The cygfinance.com account this company belongs to. */
  customer: { id: number; name: string; email: string | null } | null;
  createdAt: string;
  deletedAt: string | null;
  contactInfo: {
    personalName: string | null;
    privateEmail: string | null;
    privatePhone: string | null;
  } | null;
  legalInfo: {
    neq: string | null;
    revenueQcId: string | null;
    craBn: string | null;
    fiscalYear: string | null;
  } | null;
  accountant: {
    name: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  billing: {
    billingEmail: string | null;
    billingPassword: string | null;
  } | null;
  /** The first assignee — kept for older readers; use `assignedUsers`. */
  assignedUser: AssignedUser | null;
  /** Every user assigned to the company, oldest assignment first. */
  assignedUsers: AssignedUser[];
  todos: TodoItem[];
}

export async function fetchCompany(token: string, id: number): Promise<CompanyDetail> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}`, { headers: JSON_HEADERS });
  if (!res.ok) throw new Error('Failed to fetch company');
  return res.json() as Promise<CompanyDetail>;
}

// ─── Update company ───────────────────────────────────────────────────────────

export interface UpdateCompanyData {
  supportNumber?: string;
  businessName?: string;
  businessType?: string;
  companyType?: string;
  companyActivity?: string;
  country?: string;
  qbPlan?: string;
  /** `null` clears it back to "not answered". */
  trackOpenBills?: boolean | null;
  personalName?: string;
  privateEmail?: string;
  privatePhone?: string;
  neq?: string;
  revenueQcId?: string;
  craBn?: string;
  fiscalYear?: string;
  accountantName?: string;
  accountantEmail?: string;
  accountantPhone?: string;
  billingEmail?: string;
  billingPassword?: string;
}

export async function updateCompany(
  token: string,
  id: number,
  data: UpdateCompanyData,
): Promise<{ id: number }> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to update company');
  }
  return res.json() as Promise<{ id: number }>;
}

// ─── Customer account (step8 #22, ADMIN) ─────────────────────────────────────

/** Change or remove (null) the cygfinance.com account a company belongs to. */
export async function setCompanyCustomer(
  token: string,
  id: number,
  customerId: number | null,
): Promise<{ customerId: number | null }> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}/customer`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ customerId }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Could not change the customer account');
  }
  return res.json() as Promise<{ customerId: number | null }>;
}

// ─── Delete company ──────────────────────────────────────────────────────────

export async function deleteCompany(token: string, id: number): Promise<void> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}`, {
    method: 'DELETE',
    headers: JSON_HEADERS,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to delete company');
  }
}

// ─── Deleted companies ────────────────────────────────────────────────────────

export interface DeletedCompanySummary {
  id: number;
  businessName: string;
  country: string | null;
  businessType: string | null;
  deletedAt: string;
}

export async function fetchDeletedCompanies(token: string): Promise<DeletedCompanySummary[]> {
  const res = await fetchWithAuth(token, `${API}/companies/deleted`, { headers: JSON_HEADERS });
  if (!res.ok) throw new Error('Failed to fetch deleted companies');
  return res.json() as Promise<DeletedCompanySummary[]>;
}

export async function restoreCompany(token: string, id: number): Promise<void> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}/restore`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to restore company');
  }
}

export async function permanentDeleteCompany(token: string, id: number): Promise<void> {
  const res = await fetchWithAuth(token, `${API}/companies/${id}/permanent`, {
    method: 'DELETE',
    headers: JSON_HEADERS,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to permanently delete company');
  }
}

// ─── Assign user ─────────────────────────────────────────────────────────────

/** Sets the company's assignees to exactly `userIds` (`[]` = unassigned). */
export async function assignCompanyUsers(
  token: string,
  companyId: number,
  userIds: number[],
): Promise<{ ok: boolean; assignedUsers: AssignedUser[] }> {
  const res = await fetchWithAuth(token, `${API}/companies/${companyId}/assign`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ userIds }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Failed to assign users');
  }
  return res.json() as Promise<{ ok: boolean; assignedUsers: AssignedUser[] }>;
}
