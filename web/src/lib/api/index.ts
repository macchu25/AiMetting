import { authApi } from './auth';
import { workspacesApi } from './workspaces';
import { meetingsApi } from './meetings';
import { tasksApi } from './tasks';
import { chatApi } from './chat';
import { projectsApi } from './projects';
import { notificationsApi } from './notifications';
import { dmApi } from './dm';

/** Unified API client — each domain lives in its own module under lib/api/ */
export const api = {
  ...authApi,
  ...workspacesApi,
  ...meetingsApi,
  ...tasksApi,
  ...chatApi,
  ...projectsApi,
  ...notificationsApi,
  ...dmApi
};

export { BASE_URL, API_HOST, getHeaders, getUploadHeaders } from './client';
