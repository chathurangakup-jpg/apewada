import { createSlice } from "@reduxjs/toolkit";
import { logoutCurrentUser } from "../profile/profileThunk";
import { AuthUser } from "./authServices";
import {
  loginGuest,
  loginUser,
  registerUser,
  sendOtp,
  switchRole,
} from "./authThunk";

interface ApiAuthState {
  user: AuthUser | null;
  token: string | null;
  role: string | null;
  isLoading: boolean;
  error: string | null;
  registrationMessage: string | null;
}

const initialState: ApiAuthState = {
  user: null,
  token: null,
  role: null,
  isLoading: false,
  error: null,
  registrationMessage: null,
};

const authSlice = createSlice({
  name: "apiAuth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    clearApiAuth(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      state.registrationMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendOtp.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendOtp.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(sendOtp.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload ?? action.error.message ?? "Unable to send OTP";
      })
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.registrationMessage = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.registrationMessage = action.payload.message;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.role = action.payload.user.role;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload ?? action.error.message ?? "Registration failed";
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.role = action.payload.user.role;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload ?? action.error.message ?? "Login failed";
      })
      .addCase(loginGuest.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginGuest.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = action.payload.token;
        state.role = action.payload.role;
      })
      .addCase(loginGuest.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload ?? action.error.message ?? "Guest login failed";
      })
      .addCase(switchRole.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(switchRole.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = action.payload.token;
        state.role = action.payload.role;
        if (state.user) {
          state.user.role = action.payload.role;
        }
      })
      .addCase(switchRole.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload ?? action.error.message ?? "Unable to switch role";
      })
      .addCase(logoutCurrentUser.fulfilled, () => initialState);
  },
});

export const { clearAuthError, clearApiAuth } = authSlice.actions;
export default authSlice.reducer;
