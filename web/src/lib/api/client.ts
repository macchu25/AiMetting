export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export const API_HOST = BASE_URL.replace(/\/api\/?$/, '');

export const getHeaders = (options?: { json?: boolean }) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const activeWorkspaceId = typeof window !== 'undefined' ? localStorage.getItem('activeWorkspaceId') : null;
  return {
    ...(options?.json !== false ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeWorkspaceId ? { 'X-Workspace-Id': activeWorkspaceId } : {})
  };
};

export const getUploadHeaders = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const activeWorkspaceId = typeof window !== 'undefined' ? localStorage.getItem('activeWorkspaceId') : null;
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(activeWorkspaceId ? { 'X-Workspace-Id': activeWorkspaceId } : {})
  };
};

export async function parseJsonResponse(res: Response, fallbackError: string) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || fallbackError);
  return data;
}
