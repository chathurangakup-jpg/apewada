import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  login,
  logout,
  register,
  updateCustomerProfile,
  updateProfile,
  updateWorkerProfile,
} from "./userThunk";
import { initialUserState } from "./userServices";
import { CustomerProfile, User, WorkerProfile } from "./user.types";

const userSlice = createSlice({
  name: "auth",
  initialState: initialUserState,
  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    setCustomerProfile: (
      state,
      action: PayloadAction<CustomerProfile | null>,
    ) => {
      state.customerProfile = action.payload;
    },
    setWorkerProfile: (state, action: PayloadAction<WorkerProfile | null>) => {
      state.workerProfile = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.customerProfile = action.payload.customerProfile;
        state.workerProfile = action.payload.workerProfile;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.error = action.error.message || "Login failed";
      })
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.customerProfile = action.payload.customerProfile;
        state.workerProfile = action.payload.workerProfile;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.error = action.error.message || "Registration failed";
      })
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.customerProfile = null;
        state.workerProfile = null;
        state.error = null;
      })
      .addCase(logout.rejected, (state) => {
        state.isLoading = false;
      })
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
        if (state.customerProfile) state.customerProfile.user = action.payload;
        if (state.workerProfile) state.workerProfile.user = action.payload;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || "Failed to update profile";
      })
      .addCase(updateCustomerProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateCustomerProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.customerProfile = action.payload;
      })
      .addCase(updateCustomerProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.error.message || "Failed to update customer profile";
      })
      .addCase(updateWorkerProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateWorkerProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.workerProfile = action.payload;
      })
      .addCase(updateWorkerProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.error.message || "Failed to update worker profile";
      });
  },
});

export const {
  setUser,
  setCustomerProfile,
  setWorkerProfile,
  clearError,
  setLoading,
  updateUser,
} = userSlice.actions;

export default userSlice.reducer;
