import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await parseJsonResponse(res, 'Failed to login');
    if (data.token) localStorage.setItem('token', data.token);
    return data;
  },

  register: async (name: string, email: string, password: string) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await parseJsonResponse(res, 'Failed to register');
    if (data.token) localStorage.setItem('token', data.token);
    return data;
  },

  getProfile: async () => {
    const res = await fetch(`${BASE_URL}/auth/profile`, { headers: getHeaders() });
    if (res.status === 401) return null;
    return parseJsonResponse(res, 'Failed to load profile');
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('activeWorkspaceId');
  },

  updateProfile: async (
    name?: string,
    email?: string,
    password?: string,
    statusText?: string,
    statusEmoji?: string,
    isAway?: boolean
  ) => {
    const res = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ name, email, password, statusText, statusEmoji, isAway })
    });
    return parseJsonResponse(res, 'Failed to update profile');
  }
};
