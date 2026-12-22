import { http } from './client';

export type TaskCycleType = 'DAYS' | 'MONTHLY_DATE' | 'WEEKLY_DAY' | 'MONTHLY_WEEKDAY' | 'QUARTERLY' | 'YEARLY';

export interface AppTask {
  id: number;
  title: string;
  description: string | null;
  note: string | null;
  isGeneral: boolean;
  defaultCycle: number;
  defaultCycleType?: TaskCycleType;
  defaultCycleDay?: number | null;
  defaultCycleNth?: number | null;
  isImportant: boolean;
  canBeDisabled: boolean;
  isSnoozable: boolean;
  orderNumber: number | null;
  createdAt: string;
  openTodos: number;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  isGeneral?: boolean;
  defaultCycle?: number;
  defaultCycleType?: TaskCycleType;
  defaultCycleDay?: number;
  defaultCycleNth?: number;
  isImportant?: boolean;
  canBeDisabled?: boolean;
  isSnoozable?: boolean;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  isGeneral?: boolean;
  defaultCycle?: number;
  defaultCycleType?: TaskCycleType;
  defaultCycleDay?: number;
  defaultCycleNth?: number;
  isImportant?: boolean;
  canBeDisabled?: boolean;
  isSnoozable?: boolean;
  orderNumber?: number | null;
}

export interface AssignTaskData {
  companyId: number;
  dueDate?: string;
  cycle?: number;
  note?: string;
}

export function fetchTasks(token: string): Promise<AppTask[]> {
  return http({ url: '/api/tasks', token, errorMessage: 'Request failed' });
}

export function createTask(token: string, data: CreateTaskData): Promise<AppTask> {
  return http({ method: 'POST', url: '/api/tasks', data, token, errorMessage: 'Request failed' });
}

export function updateTask(token: string, id: number, data: UpdateTaskData): Promise<AppTask> {
  return http({ method: 'PATCH', url: `/api/tasks/${id}`, data, token, errorMessage: 'Request failed' });
}

export function deleteTask(token: string, id: number): Promise<{ id: number }> {
  return http({ method: 'DELETE', url: `/api/tasks/${id}`, token, errorMessage: 'Request failed' });
}

export async function assignTask(token: string, taskId: number, data: AssignTaskData): Promise<void> {
  await http({ method: 'POST', url: `/api/tasks/${taskId}/assign`, data, token, errorMessage: 'Request failed' });
}
