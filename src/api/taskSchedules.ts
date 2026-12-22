import { APIClient, http } from './client';

const BASE = '/api/task-schedules';

export type CycleType = 'DAYS' | 'MONTHLY_DATE' | 'WEEKLY_DAY' | 'MONTHLY_WEEKDAY' | 'QUARTERLY' | 'YEARLY';

export interface AppTaskSchedule {
  id: number;
  taskId: number;
  companyId: number;
  cycle: number;
  cycleType: CycleType;
  cycleDay: number | null;
  cycleNth: number | null;
  note: string | null;
  userNote: string | null;
  isImportant: boolean;
  startDate: string | null;
  /** "HH:mm" New York — the todo is created at this time on its due day. */
  timeOfDay: string;
  nextTodoDate: string | null;
  createdAt: string;
  deletedAt: string | null;
  isManuallyAdded: boolean;
  task: { id: number; title: string; description: string | null; canBeDisabled: boolean; orderNumber: number | null };
}

const schedules = new APIClient<AppTaskSchedule>(BASE);

export function fetchSchedulesByCompany(token: string, companyId: number): Promise<AppTaskSchedule[]> {
  return http({
    url: `${BASE}?companyId=${companyId}`,
    token,
    errorMessage: 'Failed to load schedules',
    serverMessage: false,
  });
}

export function createSchedule(
  token: string,
  data: {
    taskId: number;
    companyId: number;
    cycle?: number;
    cycleType?: CycleType;
    cycleDay?: number;
    cycleNth?: number;
    note?: string;
    startDate?: string;
    timeOfDay?: string;
  },
): Promise<AppTaskSchedule> {
  return schedules.post(data, { token, errorMessage: 'Failed to create schedule' });
}

export function updateSchedule(
  token: string,
  id: number,
  data: {
    cycle?: number;
    cycleType?: CycleType;
    cycleDay?: number | null;
    cycleNth?: number | null;
    note?: string | null;
    startDate?: string | null;
    timeOfDay?: string;
  },
): Promise<AppTaskSchedule> {
  return schedules.patch(id, data, { token, errorMessage: 'Failed to update schedule' });
}

export function toggleSchedule(token: string, id: number): Promise<AppTaskSchedule> {
  return http({
    method: 'PATCH',
    url: `${BASE}/${id}/toggle`,
    token,
    errorMessage: 'Failed to toggle schedule',
  });
}

export function toggleScheduleImportant(token: string, id: number): Promise<{ id: number; isImportant: boolean }> {
  return http({
    method: 'PATCH',
    url: `${BASE}/${id}/toggle-important`,
    token,
    errorMessage: 'Failed to toggle important',
  });
}

export async function updateScheduleUserNote(token: string, id: number, note: string | null): Promise<void> {
  await http({
    method: 'PATCH',
    url: `${BASE}/${id}/user-note`,
    data: { note: note ?? undefined },
    token,
    errorMessage: 'Failed to update note',
    serverMessage: false,
  });
}

export function deleteSchedule(token: string, id: number): Promise<void> {
  return schedules.delete(id, { token, errorMessage: 'Failed to delete schedule' });
}
