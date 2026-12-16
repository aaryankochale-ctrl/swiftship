import type { AuthUser, DatabaseState, TableKey } from '../types/courier';

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const USE_BACKEND_FLAG = (import.meta.env.VITE_USE_BACKEND || '').trim().toLowerCase() === 'true';

/**
 * Backend mode activates when VITE_USE_BACKEND=true OR when VITE_API_BASE_URL
 * points to a deployed non-localhost backend (e.g., AWS EC2 API URL on Vercel).
 * This keeps standalone frontend previews working cleanly before AWS setup is finished.
 */
export function isBackendEnabled(): boolean {
  if (!RAW_BASE_URL) return false;
  if (USE_BACKEND_FLAG) return true;
  return !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(RAW_BASE_URL);
}

export function getApiBaseUrl(): string {
  return RAW_BASE_URL;
}

// Keep short-lived JWT access token strictly in memory (never store refresh tokens in localStorage).
let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export interface ApiUserResponse {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  branch: string;
  avatarUrl: string;
  authProvider: 'local' | 'google';
  emailVerified: boolean;
}

export interface AuthTokenResponse {
  access: string;
  refresh?: string;
  user: ApiUserResponse;
}

export function mapApiUserToAuthUser(u: ApiUserResponse): AuthUser {
  return {
    id: String(u.id),
    name: u.fullName || u.email.split('@')[0],
    email: u.email,
    phone: u.phone || '',
    role: u.role || 'Logistics Coordinator',
    branch: u.branch || 'Mumbai Central Hub (BR-01)',
    avatarUrl: u.avatarUrl || undefined,
    authProvider: u.authProvider,
    emailVerified: u.emailVerified,
  };
}

export const TABLE_ENDPOINTS: Record<TableKey, string> = {
  customers: '/api/v1/customers/',
  employees: '/api/v1/employees/',
  branches: '/api/v1/branches/',
  couriers: '/api/v1/couriers/',
  shipments: '/api/v1/shipments/',
  payments: '/api/v1/payments/',
  vehicles: '/api/v1/vehicles/',
  deliveryStaff: '/api/v1/delivery-staff/',
  tracking: '/api/v1/tracking/',
  deliveries: '/api/v1/deliveries/',
  complaints: '/api/v1/complaints/',
  feedback: '/api/v1/feedback/',
  routes: '/api/v1/routes/',
  insurance: '/api/v1/insurance/',
};

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (!isBackendEnabled()) return null;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${RAW_BASE_URL}/api/auth/token/refresh/`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (!res.ok) {
          clearAccessToken();
          return null;
        }
        const data = (await res.json()) as { access?: string };
        if (data.access) {
          setAccessToken(data.access);
          return data.access;
        }
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    for (const val of Object.values(record)) {
      if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
      if (typeof val === 'string') return val;
    }
  }
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  if (!isBackendEnabled()) {
    throw new ApiError('Backend API mode is not enabled.', 0);
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const response = await fetch(`${RAW_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401) {
    const nextToken = await refreshAccessTokenSingleFlight();
    if (nextToken) {
      return apiRequest<T>(path, options, false);
    }
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(parsed, `Request failed with status ${response.status}`),
      response.status
    );
  }

  return parsed as T;
}

export const authApi = {
  async googleSignIn(payload: {
    id_token?: string;
    access_token?: string;
    remember_me?: boolean;
  }): Promise<AuthTokenResponse> {
    const res = await apiRequest<AuthTokenResponse>(
      '/api/auth/google/',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    );
    setAccessToken(res.access);
    return res;
  },

  async login(payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<AuthTokenResponse> {
    const res = await apiRequest<AuthTokenResponse>(
      '/api/auth/login/',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    );
    setAccessToken(res.access);
    return res;
  },

  async register(payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }): Promise<AuthTokenResponse> {
    const res = await apiRequest<AuthTokenResponse>(
      '/api/auth/register/',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    );
    setAccessToken(res.access);
    return res;
  },

  async refreshSession(): Promise<AuthUser | null> {
    const token = await refreshAccessTokenSingleFlight();
    if (!token) return null;
    try {
      const me = await apiRequest<ApiUserResponse>('/api/auth/me/', { method: 'GET' }, false);
      return mapApiUserToAuthUser(me);
    } catch {
      clearAccessToken();
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/api/auth/logout/', { method: 'POST', body: JSON.stringify({}) }, false);
    } finally {
      clearAccessToken();
    }
  },
};

export const courierApi = {
  bootstrap(): Promise<DatabaseState> {
    return apiRequest<DatabaseState>('/api/v1/bootstrap/', { method: 'GET' });
  },

  create<T extends TableKey>(table: T, record: Record<string, unknown>): Promise<DatabaseState[T][number]> {
    return apiRequest<DatabaseState[T][number]>(TABLE_ENDPOINTS[table], {
      method: 'POST',
      body: JSON.stringify(record),
    });
  },

  update<T extends TableKey>(
    table: T,
    id: string,
    updates: Record<string, unknown>
  ): Promise<DatabaseState[T][number]> {
    return apiRequest<DatabaseState[T][number]>(`${TABLE_ENDPOINTS[table]}${encodeURIComponent(id)}/`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  remove(table: TableKey, id: string): Promise<void> {
    return apiRequest<void>(`${TABLE_ENDPOINTS[table]}${encodeURIComponent(id)}/`, {
      method: 'DELETE',
    });
  },
};
