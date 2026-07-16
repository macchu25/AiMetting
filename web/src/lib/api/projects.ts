import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const projectsApi = {
  getProjects: async () => {
    const res = await fetch(`${BASE_URL}/projects`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch projects');
  },

  createProject: async (
    name: string,
    description?: string,
    isPrivate?: boolean,
    members?: string[]
  ) => {
    const res = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name, description, isPrivate, members })
    });
    return parseJsonResponse(res, 'Failed to create project');
  },

  updateProject: async (
    projectId: string,
    updates: { name?: string; description?: string; isPrivate?: boolean; members?: string[] }
  ) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates)
    });
    return parseJsonResponse(res, 'Failed to update project');
  },

  kickMember: async (projectId: string, memberId: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/members/${memberId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to kick member');
  },

  getProjectMessages: async (projectId: string, before?: string, limit = 50) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (before) params.set('before', before);
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages?${params}`, {
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to fetch project messages');
  },

  sendProjectMessage: async (
    projectId: string,
    message: string,
    parentId?: string,
    attachments?: unknown[]
  ) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message, parentId, attachments })
    });
    return parseJsonResponse(res, 'Failed to send project message');
  },

  getThreadReplies: async (projectId: string, messageId: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages/${messageId}/replies`, {
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to fetch thread replies');
  },

  toggleMessageReaction: async (projectId: string, messageId: string, emoji: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages/${messageId}/react`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ emoji })
    });
    return parseJsonResponse(res, 'Failed to toggle reaction');
  },

  uploadChatAttachment: async (projectId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    const headers = getHeaders({ json: false });

    const res = await fetch(`${BASE_URL}/projects/${projectId}/upload-attachment`, {
      method: 'POST',
      headers,
      body: formData
    });
    return parseJsonResponse(res, 'Failed to upload attachment');
  },

  editMessage: async (projectId: string, messageId: string, message: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages/${messageId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ message })
    });
    return parseJsonResponse(res, 'Failed to edit message');
  },

  deleteMessage: async (projectId: string, messageId: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages/${messageId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to delete message');
  },

  pinMessage: async (projectId: string, messageId: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/messages/${messageId}/pin`, {
      method: 'POST',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to pin message');
  },

  getPinnedMessages: async (projectId: string) => {
    const res = await fetch(`${BASE_URL}/projects/${projectId}/pinned-messages`, {
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to fetch pinned messages');
  }
};
