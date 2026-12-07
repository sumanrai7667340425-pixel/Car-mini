import type { BankDetails, PlanItem, UserProfile } from './types';

const TOKEN_KEY = 'green_ev_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong') as Error & {
      needsRecharge?: boolean;
      shortfall?: number;
      status?: number;
    };
    err.needsRecharge = data.needsRecharge;
    err.shortfall = data.shortfall;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  getPlans: () => request<{ plans: PlanItem[] }>('/api/plans'),

  register: (payload: {
    name: string;
    phone: string;
    password: string;
    confirmPassword: string;
    inviteCode?: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { phone: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () => request<{ user: UserProfile }>('/api/me'),

  deposit: (amount: number, utr?: string) =>
    request<{ user: UserProfile }>('/api/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount, utr }),
    }),

  withdraw: (amount: number) =>
    request<{ user: UserProfile }>('/api/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  buyPlan: (planId: string) =>
    request<{ user: UserProfile }>('/api/plans/buy', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    }),

  claimIncome: (purchaseId: string) =>
    request<{ user: UserProfile }>(`/api/plans/${encodeURIComponent(purchaseId)}/claim`, {
      method: 'POST',
    }),

  saveBank: (details: BankDetails) =>
    request<{ user: UserProfile }>('/api/account/bank', {
      method: 'POST',
      body: JSON.stringify(details),
    }),
};
