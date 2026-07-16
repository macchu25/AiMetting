import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const tasksApi = {
  getTasks: async () => {
    const res = await fetch(`${BASE_URL}/tasks`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch tasks');
  },

  createTask: async (taskData: Record<string, unknown>) => {
    const res = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(taskData)
    });
    return parseJsonResponse(res, 'Failed to create task');
  },

  updateTask: async (id: string, updateData: Record<string, unknown>) => {
    const res = await fetch(`${BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updateData)
    });
    return parseJsonResponse(res, 'Failed to update task');
  },

  deleteTask: async (id: string) => {
    const res = await fetch(`${BASE_URL}/tasks/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to delete task');
  }
};
