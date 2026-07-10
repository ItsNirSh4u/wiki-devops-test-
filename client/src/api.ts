const API_BASE = '/api';

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export interface WikiPageData {
  _id: string;
  title: string;
  slug: string;
  content: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  html?: string;
  prev?: { slug: string; title: string } | null;
  next?: { slug: string; title: string } | null;
}

export interface PageVersionData {
  version: number;
  title: string;
  updatedBy: string;
  createdAt: string;
}

export interface AuthStatus {
  authenticated: boolean;
  username?: string | null;
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      request<AuthStatus>('/auth/login', { method: 'POST', body: { username, password } }),
    register: (username: string, password: string, adminPassword: string) =>
      request<{ message: string; username: string }>('/auth/register', { method: 'POST', body: { username, password, adminPassword } }),
    logout: () => request<AuthStatus>('/auth/logout', { method: 'POST' }),
    me: () => request<AuthStatus>('/auth/me'),
  },
  pages: {
    list: () => request<WikiPageData[]>('/pages'),
    get: (slug: string) => request<WikiPageData>(`/pages/${slug}`),
    create: (title: string, content: string) =>
      request<WikiPageData>('/pages', { method: 'POST', body: { title, content } }),
    update: (slug: string, title: string, content: string) =>
      request<WikiPageData>(`/pages/${slug}`, { method: 'PUT', body: { title, content } }),
    delete: (slug: string) =>
      request<{ message: string }>(`/pages/${slug}`, { method: 'DELETE' }),
    togglePublish: (slug: string) =>
      request<WikiPageData>(`/pages/${slug}/publish`, { method: 'POST' }),
    history: (slug: string) =>
      request<PageVersionData[]>(`/pages/${slug}/history`),
    version: (slug: string, version: number) =>
      request<WikiPageData>(`/pages/${slug}/history/${version}`),
    restore: (slug: string, version: number) =>
      request<WikiPageData>(`/pages/${slug}/restore/${version}`, { method: 'POST' }),
  },
  upload: {
    image: async (file: File): Promise<{ url: string }> => {
      const form = new FormData();
      form.append('image', file);
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      return data;
    },
  },
};
