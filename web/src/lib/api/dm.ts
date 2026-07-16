import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const dmApi = {
  getDmConversations: async (workspaceId: string) => {
    const res = await fetch(`${BASE_URL}/dm/conversations?workspaceId=${workspaceId}`, {
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to load DM conversations');
  },

  getDmMessages: async (otherUserId: string, workspaceId: string) => {
    const res = await fetch(`${BASE_URL}/dm/${otherUserId}?workspaceId=${workspaceId}`, {
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to load DM messages');
  },

  sendDm: async (otherUserId: string, message: string, workspaceId: string) => {
    const res = await fetch(`${BASE_URL}/dm/${otherUserId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message, workspaceId })
    });
    return parseJsonResponse(res, 'Failed to send DM');
  }
};
