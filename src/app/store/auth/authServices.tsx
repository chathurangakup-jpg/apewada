import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type AccountRole = "CUSTOMER" | "WORKER";
export type SessionRole = AccountRole | "GUEST";
export type PreferredLanguage = "EN" | "SI";

export interface AuthSession {
  token: string;
  role: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  preferredLanguage: PreferredLanguage;
  avatarPath: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface RegisterRequest {
  name: string;
  email?: string;
  phone: string;
  otp: string;
  role: AccountRole;
  preferredLanguage: PreferredLanguage;
}

export interface LoginRequest {
  phone: string;
}

export interface SwitchRoleRequest {
  targetRole: AccountRole;
}

export interface SendOtpRequest {
  phone: string;
  purpose: "REGISTER";
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface LoginData {
  token: string;
  user: AuthUser;
}

interface RegisterData {
  token: string;
  user: AuthUser;
}

interface GuestData {
  token: string;
  role: string;
  expiresIn: string;
}

interface SwitchRoleData {
  token: string;
  role?: AccountRole;
}

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://api.yourdomain.com"
).replace(/\/$/, "");
const AUTH_TOKEN_KEY = "apeweda-auth-token";
const AUTH_SESSION_KEY = "apeweda-auth-session";

async function post<T>(path: string, body: object): Promise<ApiResponse<T>> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const result = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !result.success) {
    throw new Error(result.message || "The request could not be completed");
  }

  return result;
}

async function patch<T>(
  path: string,
  token: string,
  body: object,
): Promise<ApiResponse<T>> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const result = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !result.success) {
    throw new Error(result.message || "The request could not be completed");
  }

  return result;
}

async function persistAuthSession(session: AuthSession): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.setItemAsync(AUTH_SESSION_KEY, JSON.stringify(session), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
}

export async function sendRegistrationOtp(
  request: SendOtpRequest,
): Promise<{ message: string }> {
  const result = await post<null>("/api/auth/send-otp", request);
  return { message: result.message };
}

export async function registerAccount(
  request: RegisterRequest,
): Promise<LoginData & { message: string }> {
  const result = await post<RegisterData>("/api/auth/register", request);
  await persistAuthSession({
    token: result.data.token,
    role: result.data.user.role,
  });
  return { message: result.message, ...result.data };
}

export async function loginAccount(request: LoginRequest): Promise<LoginData> {
  const result = await post<LoginData>("/api/auth/login", request);
  await persistAuthSession({
    token: result.data.token,
    role: result.data.user.role,
  });
  return result.data;
}

export async function loginAsGuest(): Promise<AuthSession> {
  const response = await fetch(`${BASE_URL}/api/auth/guest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const result = (await response.json()) as {
    data?: GuestData;
    message?: string;
  };

  if (!response.ok || !result.data?.token || !result.data.role) {
    throw new Error(result.message || "Unable to start a guest session");
  }

  const session = {
    token: result.data.token,
    role: result.data.role,
  };
  await persistAuthSession(session);
  return session;
}

export async function switchAccountRole(
  token: string,
  request: SwitchRoleRequest,
): Promise<AuthSession> {
  const result = await patch<SwitchRoleData>(
    "/api/user/me/switch-role",
    token,
    request,
  );
  const session: AuthSession = {
    token: result.data.token,
    role: result.data.role ?? request.targetRole,
  };

  await persistAuthSession(session);
  return session;
}

export async function getStoredAuthSession(): Promise<AuthSession | null> {
  if (Platform.OS === "web") {
    return null;
  }

  const storedSession = await SecureStore.getItemAsync(AUTH_SESSION_KEY);
  if (storedSession) {
    try {
      const session = JSON.parse(storedSession) as Partial<AuthSession>;
      if (typeof session.token === "string" && typeof session.role === "string") {
        return { token: session.token, role: session.role };
      }
    } catch {
      await SecureStore.deleteItemAsync(AUTH_SESSION_KEY);
    }
  }

  const legacyToken = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  return legacyToken ? { token: legacyToken, role: "" } : null;
}

export async function getStoredAuthToken(): Promise<string | null> {
  return (await getStoredAuthSession())?.token ?? null;
}

export async function removeStoredAuthToken(): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.deleteItemAsync(AUTH_SESSION_KEY);
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
}
