import { API_HOST, BASE_URL, getHeaders, getUploadHeaders, parseJsonResponse } from './client';

export const meetingsApi = {
  getMeetings: async () => {
    const res = await fetch(`${BASE_URL}/meetings`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch meetings');
  },

  getMeetingDetails: async (id: string) => {
    const res = await fetch(`${BASE_URL}/meetings/${id}`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch meeting details');
  },

  uploadMeeting: async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/meetings/upload`, {
      method: 'POST',
      headers: getUploadHeaders(),
      body: formData
    });
    return parseJsonResponse(res, 'Failed to process and upload meeting');
  },

  deleteMeeting: async (id: string) => {
    const res = await fetch(`${BASE_URL}/meetings/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to delete meeting');
  },

  getPDFDownloadUrl: (id: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
    return `${BASE_URL}/meetings/${id}/pdf?token=${encodeURIComponent(token || '')}`;
  },

  getAudioUrl: (path: string) => {
    if (!path) return '';
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : '';
    return `${API_HOST}${path}?token=${encodeURIComponent(token || '')}`;
  }
};
