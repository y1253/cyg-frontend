import { http } from './client';

/** One block of the AI's instructions (step12, `AiInstruction`). */
export interface AiInstruction {
  id: number;
  key: string;
  /** ASSISTANT | ATTACHMENT_READER | MATCHER | STATEMENT_READER | PRODUCT_CATEGORIZER | BANK_FEED_CATEGORIZER | SALES */
  target: string;
  title: string;
  text: string;
  /** The strong AI's own prompt (only staff change it). */
  isStrong: boolean;
  /** Only staff change it (the strong AI may not). */
  locked: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface AiInstructionChange {
  id: number;
  instructionId: number;
  key: string;
  title: string;
  /** CREATE | UPDATE | DELETE | REVERT */
  action: string;
  beforeText: string | null;
  afterText: string | null;
  reason: string | null;
  /** STRONG_AI | STAFF | SEED */
  by: string;
  staffUser: { id: number; name: string } | null;
  escalationId: number | null;
  revertedAt: string | null;
  createdAt: string;
}

export type EscalationVerdict = 'RUNNING' | 'FIXED' | 'NOT_AN_ISSUE' | 'UNSURE' | 'FAILED';

/** A customer's complaint the regular AI handed to the strong AI. */
export interface AiEscalation {
  id: number;
  customer: { id: number; name: string; email: string | null } | null;
  companyName: string | null;
  channel: string;
  complaint: string;
  verdict: EscalationVerdict;
  summary: string | null;
  redo: string | null;
  model: string;
  durationMs: number | null;
  createdAt: string;
  changes: number;
}

export function fetchAiInstructions(token: string): Promise<AiInstruction[]> {
  return http({ url: '/api/ai-instructions', token, errorMessage: 'Failed to load the AI instructions' });
}

export function updateAiInstruction(
  token: string,
  id: number,
  data: { text: string; reason?: string },
): Promise<AiInstruction> {
  return http({
    method: 'PATCH',
    url: `/api/ai-instructions/${id}`,
    data,
    token,
    errorMessage: 'Failed to save the instruction',
  });
}

export function fetchAiInstructionChanges(token: string): Promise<AiInstructionChange[]> {
  return http({ url: '/api/ai-instructions/changes', token, errorMessage: 'Failed to load the changes' });
}

export async function revertAiInstructionChange(token: string, changeId: number): Promise<void> {
  await http({
    method: 'POST',
    url: `/api/ai-instructions/changes/${changeId}/revert`,
    token,
    errorMessage: 'Failed to revert the change',
  });
}

export function fetchAiEscalations(token: string): Promise<AiEscalation[]> {
  return http({ url: '/api/ai-instructions/escalations', token, errorMessage: 'Failed to load the checked problems' });
}
