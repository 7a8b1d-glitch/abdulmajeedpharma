import type { AdminDashboard, DrugClass, DrugDetail, DrugSummary, SearchQuery, SearchResult, Stats } from "./types";

/** Same-origin API base. In dev Vite proxies /api to the FastAPI server. */
const BASE = "/api/v1";
const TOKEN_KEY = "aph.admin.token";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    ...init,
  });
  if (!res.ok) {
    let message = `خطأ في الخادم (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail)) message = "بيانات غير صالحة — تحقق من المدخلات";
    } catch {
      /* keep default message */
    }
    if (res.status === 401) clearToken();
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function qs(query: Record<string, unknown> | object): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const api = {
  classes: () => request<DrugClass[]>("/classes"),
  stats: () => request<Stats>("/stats"),
  drugs: (query: SearchQuery) => request<SearchResult>(`/drugs${qs(query)}`),
  drug: (slug: string) => request<DrugDetail>(`/drugs/${encodeURIComponent(slug)}`),
  alternatives: (slug: string) => request<DrugSummary[]>(`/alternatives${qs({ slug })}`),

  favorites: (deviceId: string) => request<DrugSummary[]>(`/favorites${qs({ deviceId })}`),
  toggleFavorite: (deviceId: string, drugSlug: string) =>
    request<{ drug_slug: string; favorite: boolean }>("/favorites", {
      method: "POST",
      body: JSON.stringify({ device_id: deviceId, drug_slug: drugSlug }),
    }),

  login: (username: string, password: string) =>
    request<{ access_token: string; username: string }>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  dashboard: () => request<AdminDashboard>("/admin/dashboard", { headers: authHeaders() }),
  adminDrugs: (q?: string) => request<SearchResult>(`/admin/drugs${qs({ q })}`, { headers: authHeaders() }),
  patchDrug: (slug: string, patch: Record<string, unknown>) =>
    request<{ slug: string; updated: string[] }>(`/admin/drugs/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify(patch),
    }),
};

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function hasToken(): boolean {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

/** Stable anonymous device id for server-side favourites. */
export function getDeviceId(): string {
  const key = "aph.device";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `web-${crypto.randomUUID()}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function formatPrice(price: number | null): string {
  if (price === null || price === undefined) return "السعر غير متوفر";
  return `${price.toLocaleString("ar-YE")} ريال`;
}
