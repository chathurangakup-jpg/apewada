import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type AccountRole = "CUSTOMER" | "WORKER";
export type PreferredLanguage = "EN" | "SI";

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

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://api.yourdomain.com"
).replace(/\/$/, "");
const AUTH_TOKEN_KEY = "apeweda-auth-token";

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

async function persistAuthToken(token: string): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token, {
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
  await persistAuthToken(result.data.token);
  return { message: result.message, ...result.data };
}

export async function loginAccount(request: LoginRequest): Promise<LoginData> {
  const result = await post<LoginData>("/api/auth/login", request);
  await persistAuthToken(result.data.token);
  return result.data;
}

export async function getStoredAuthToken(): Promise<string | null> {
  return Platform.OS === "web"
    ? null
    : SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function removeStoredAuthToken(): Promise<void> {
  if (Platform.OS !== "web") {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
}
