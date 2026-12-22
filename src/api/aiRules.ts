import { http } from './client';

export type AiRuleStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';

/** A firm-wide rule the customer site's AI assistant proposed (step11). */
export interface AiRule {
  id: number;
  text: string;
  /** MATCHING | CATEGORY | NAMING | GENERAL */
  topic: string;
  status: AiRuleStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: { id: number; name: string } | null;
  sourceCustomer: { id: number; name: string; email: string | null } | null;
}

export type AiChannel = 'BOT' | 'SMS' | 'WHATSAPP' | 'EMAIL' | 'VOICE';

export interface AiAction {
  tool?: string;
  ok?: boolean;
  summary?: string;
}

/** `GET /customers/:id/ai` — one customer's private rules and their messages with the assistant. */
export interface CustomerAi {
  rules: Array<{
    id: number;
    text: string;
    topic: string;
    companyId: number | null;
    companyName: string | null;
    createdAt: string;
  }>;
  messages: Array<{
    id: number;
    conversationId: number;
    channel: AiChannel;
    role: 'USER' | 'ASSISTANT';
    text: string;
    warning: string | null;
    actions: AiAction[] | null;
    companyId: number | null;
    companyName: string | null;
    createdAt: string;
    /** step12: this message reported a mistake and the strong AI checked it. */
    escalation: { id: number; verdict: string; summary: string | null } | null;
    /** step12e: this message asked for something the app does not do yet. */
    featureRequest: { id: number; summary: string; status: string } | null;
  }>;
}

export function fetchAiRules(token: string, status?: AiRuleStatus): Promise<AiRule[]> {
  return http({
    url: `/api/ai-rules${status ? `?status=${status}` : ''}`,
    token,
    errorMessage: 'Failed to load the AI rules',
  });
}

export async function fetchAiRulePendingCount(token: string): Promise<number> {
  const body = await http<{ count: number }>({
    url: '/api/ai-rules/pending-count',
    token,
    errorMessage: 'Failed to count the AI rules',
  });
  return body.count;
}

export function updateAiRule(
  token: string,
  id: number,
  data: { text?: string; status?: 'ACTIVE' | 'REJECTED' },
): Promise<AiRule> {
  return http({ method: 'PATCH', url: `/api/ai-rules/${id}`, data, token, errorMessage: 'Failed to save the rule' });
}

export async function deleteAiRule(token: string, id: number): Promise<void> {
  await http({ method: 'DELETE', url: `/api/ai-rules/${id}`, token, errorMessage: 'Failed to delete the rule' });
}

export function fetchCustomerAi(token: string, customerId: number): Promise<CustomerAi> {
  return http({
    url: `/api/customers/${customerId}/ai`,
    token,
    errorMessage: 'Failed to load the AI assistant history',
  });
}

export async function deleteCustomerAiRule(token: string, customerId: number, ruleId: number): Promise<void> {
  await http({
    method: 'DELETE',
    url: `/api/customers/${customerId}/ai-rules/${ruleId}`,
    token,
    errorMessage: 'Failed to delete the rule',
  });
}
