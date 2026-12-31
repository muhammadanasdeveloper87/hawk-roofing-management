import * as SecureStore from "expo-secure-store";

export type TeamRole = "MANAGER" | "WORKER";

export interface TeamUser {
  id: string;
  username: string;
  name: string;
  role: TeamRole;
  clientId: string | null;
}

interface AuthSession {
  user: TeamUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresAt: string;
}

interface MobileAuthResponse extends AuthSession {
  tokenType: "Bearer";
}

export class ApiError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
    this.name = "ApiError";
  }
}

const STORAGE_KEY = "irs-team-app.session.v1";
const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/+$/, "");

let activeSession: AuthSession | null = null;
let refreshInFlight: Promise<AuthSession | null> | null = null;
const sessionExpiredListeners = new Set<() => void>();

function notifySessionExpired() {
  for (const listener of sessionExpiredListeners) listener();
}

export function subscribeSessionExpired(listener: () => void) {
  sessionExpiredListeners.add(listener);
  return () => { sessionExpiredListeners.delete(listener); };
}

function getMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "message" in payload) {
    const value = (payload as { message?: unknown }).message;
    if (Array.isArray(value)) return value.filter((item) => typeof item === "string").join(" ") || fallback;
    if (typeof value === "string" && value.trim()) return value;
  }
  return fallback;
}

async function readPayload(response: Response): Promise<unknown> {
  const body = await response.text();
  if (!body) return null;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

async function requestRaw<T>(path: string, options: RequestInit = {}, accessToken?: string): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  headers.set("X-IRS-Client", "mobile");
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Unable to connect to the IRS server. Check your connection and API address.");
  }

  const payload = await readPayload(response);
  if (!response.ok) {
    const fallback = response.status === 401
      ? "Your session has expired. Please sign in again."
      : "Unable to complete the request. Please try again.";
    throw new ApiError(getMessage(payload, fallback), response.status);
  }
  return payload as T;
}

async function persistSession(session: AuthSession) {
  activeSession = session;
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(session));
}

async function clearStoredSession() {
  activeSession = null;
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}

function isTeamRole(role: string): role is TeamRole {
  return role === "MANAGER" || role === "WORKER";
}

function normalizeSession(response: MobileAuthResponse): AuthSession {
  if (!response?.user || !response.accessToken || !response.refreshToken || !isTeamRole(response.user.role)) {
    throw new ApiError("This account is not enabled for the IRS Team App.", 403);
  }
  return {
    user: response.user,
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresIn: response.expiresIn,
    refreshExpiresAt: response.refreshExpiresAt,
  };
}

async function loadStoredSession(): Promise<AuthSession | null> {
  if (activeSession) return activeSession;
  const saved = await SecureStore.getItemAsync(STORAGE_KEY);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved) as AuthSession;
    if (!parsed.accessToken || !parsed.refreshToken || !parsed.user || !isTeamRole(parsed.user.role)) {
      await clearStoredSession();
      return null;
    }
    activeSession = parsed;
    return parsed;
  } catch {
    await clearStoredSession();
    return null;
  }
}

async function refreshSession(): Promise<AuthSession | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const current = await loadStoredSession();
    if (!current) return null;
    try {
      const refreshed = await requestRaw<MobileAuthResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      const next = normalizeSession(refreshed);
      await persistSession(next);
      return next;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearStoredSession();
        notifySessionExpired();
        return null;
      }
      throw error;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function signIn(username: string, password: string): Promise<TeamUser> {
  const response = await requestRaw<MobileAuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: username.trim(), password }),
  });

  if (!response?.user || !isTeamRole(response.user.role)) {
    if (response?.refreshToken) {
      await requestRaw("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: response.refreshToken }),
      }).catch(() => undefined);
    }
    throw new ApiError("Manager and Worker accounts can sign in to the IRS Team App. Please use the correct app for your account.", 403);
  }

  const session = normalizeSession(response);
  await persistSession(session);
  return session.user;
}

export async function restoreSession(): Promise<TeamUser | null> {
  const saved = await loadStoredSession();
  if (!saved) return null;
  try {
    const refreshed = await refreshSession();
    return refreshed?.user ?? null;
  } catch {
    // Keep the saved session during a temporary network outage. Requests will
    // retry token refresh when the device can reach the API again.
    return saved.user;
  }
}

export async function signOut(): Promise<void> {
  const current = await loadStoredSession();
  try {
    if (current) {
      await requestRaw("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      }, current.accessToken).catch(() => undefined);
    }
  } finally {
    // Always clear local credentials even when the device is offline.
    await clearStoredSession();
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const current = await loadStoredSession();
  try {
    return await requestRaw<T>(path, options, current?.accessToken);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || path.startsWith("/auth/")) throw error;
    const refreshed = await refreshSession();
    if (!refreshed) {
      notifySessionExpired();
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
    return requestRaw<T>(path, options, refreshed.accessToken);
  }
}

export function getApiBaseUrl() {
  return apiBaseUrl;
}
