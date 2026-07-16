import { BASE_URL, getHeaders, parseJsonResponse } from './client';

export const notificationsApi = {
  getNotifications: async () => {
    const res = await fetch(`${BASE_URL}/notifications`, { headers: getHeaders() });
    return parseJsonResponse(res, 'Failed to fetch notifications');
  },

  markAllNotificationsAsRead: async () => {
    const res = await fetch(`${BASE_URL}/notifications/read-all`, {
      method: 'PUT',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to mark all as read');
  },

  markNotificationAsRead: async (notifId: string) => {
    const res = await fetch(`${BASE_URL}/notifications/${notifId}/read`, {
      method: 'PUT',
      headers: getHeaders()
    });
    return parseJsonResponse(res, 'Failed to mark notification as read');
  }
};
