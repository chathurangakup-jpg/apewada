import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  AuthUser,
  AuthSession,
  getStoredAuthSession,
  loginAccount,
  loginAsGuest,
  LoginRequest,
  registerAccount,
  RegisterRequest,
  sendRegistrationOtp,
  SendOtpRequest,
  AccountRole,
  getStoredAuthToken,
  switchAccountRole,
} from "./authServices";

export const loginGuest = createAsyncThunk<
  AuthSession,
  void,
  { rejectValue: string }
>("apiAuth/loginGuest", async (_, { rejectWithValue }) => {
  try {
    const storedSession = await getStoredAuthSession();
    return storedSession && storedSession.role !== "GUEST"
      ? storedSession
      : await loginAsGuest();
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to start guest session",
    );
  }
});

export const sendOtp = createAsyncThunk<
  { message: string },
  SendOtpRequest,
  { rejectValue: string }
>("apiAuth/sendOtp", async (request, { rejectWithValue }) => {
  try {
    return await sendRegistrationOtp(request);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to send OTP",
    );
  }
});

export const registerUser = createAsyncThunk<
  { message: string; token: string; user: AuthUser },
  RegisterRequest,
  { rejectValue: string }
>("apiAuth/register", async (request, { rejectWithValue }) => {
  try {
    return await registerAccount(request);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Registration failed",
    );
  }
});

export const loginUser = createAsyncThunk<
  { token: string; user: AuthUser },
  LoginRequest,
  { rejectValue: string }
>("apiAuth/login", async (request, { rejectWithValue }) => {
  try {
    return await loginAccount(request);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Login failed",
    );
  }
});

export const switchRole = createAsyncThunk<
  AuthSession,
  AccountRole,
  { rejectValue: string }
>("apiAuth/switchRole", async (targetRole, { getState, rejectWithValue }) => {
  try {
    const state = getState() as { apiAuth?: { token?: string | null } };
    const token = state.apiAuth?.token ?? (await getStoredAuthToken());
    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    return await switchAccountRole(token, { targetRole });
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to switch role",
    );
  }
});
