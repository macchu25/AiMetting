import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const workspacesApi = {
  getWorkspaces: async () => {
    const res = await fetch(`${BASE_URL}/workspaces`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch workspaces');
  },

  createWorkspace: async (name: string) => {
    const res = await fetch(`${BASE_URL}/workspaces`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name })
    });
    return parseJsonResponse(res, 'Failed to create workspace');
  },

  joinWorkspace: async (inviteCode: string) => {
    const res = await fetch(`${BASE_URL}/workspaces/join`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ inviteCode })
    });
    return parseJsonResponse(res, 'Failed to join workspace');
  },

  getWorkspaceDetails: async (id: string) => {
    const res = await fetch(`${BASE_URL}/workspaces/${id}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch workspace details');
  }
};
