import { http } from './client';

export interface ResolveResponse {
  id: number;
  resolved: boolean;
  resolvedAt: string | null;
}

function patchTodo<T = void>(
  token: string,
  id: number,
  action: string,
  errorMessage: string,
  data?: unknown,
): Promise<T> {
  return http<T>({ method: 'PATCH', url: `/api/todos/${id}/${action}`, data, token, errorMessage });
}

export function resolveTodo(token: string, id: number): Promise<ResolveResponse> {
  return patchTodo<ResolveResponse>(token, id, 'resolve', 'Failed to update task');
}

/** Complete every open todo of this todo's task in its own company. */
export function resolveAllOfTask(token: string, id: number): Promise<{ resolved: number }> {
  return patchTodo<{ resolved: number }>(token, id, 'resolve-all-of-task', 'Failed to complete tasks');
}

export async function deleteTodo(token: string, id: number): Promise<void> {
  await http({ method: 'DELETE', url: `/api/todos/${id}`, token, errorMessage: 'Failed to delete task' });
}

export async function setTodoCycle(token: string, id: number, cycle: number): Promise<void> {
  await patchTodo(token, id, 'set-cycle', 'Failed to set cycle', { cycle });
}

export async function removeTodoCycle(token: string, id: number): Promise<void> {
  await patchTodo(token, id, 'remove-cycle', 'Failed to remove cycle');
}

export async function snoozeTodo(token: string, id: number, days: number): Promise<void> {
  await patchTodo(token, id, 'snooze', 'Failed to snooze', { days });
}

export async function unsnoozeTodo(token: string, id: number): Promise<void> {
  await patchTodo(token, id, 'unsnooze', 'Failed to unsnooze');
}
