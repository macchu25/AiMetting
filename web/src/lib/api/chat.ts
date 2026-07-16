import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const chatApi = {
  chatWithMeeting: async (message: string, meetingId?: string) => {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message, meetingId })
    });
    return parseJsonResponse(res, 'Failed to send chat message');
  },

  getChatHistory: async (meetingId?: string) => {
    const queryParams = meetingId ? `?meetingId=${meetingId}` : '';
    const res = await fetch(`${BASE_URL}/chat/history${queryParams}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to load chat history');
  }
};
