import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  LoginCredentials,
  RegisterCredentials,
  UpdateCustomerDto,
  UpdateProfileDto,
  UpdateWorkerDto,
} from "./user.types";
import {
  loginUser as loginUserRequest,
  logoutUser,
  registerUser as registerUserRequest,
  updateCustomerProfile as updateCustomerProfileRequest,
  updateUserProfile,
  updateWorkerProfile as updateWorkerProfileRequest,
} from "./userServices";

export const login = createAsyncThunk(
  "auth/login",
  (credentials: LoginCredentials) => loginUserRequest(credentials),
);

export const register = createAsyncThunk(
  "auth/register",
  (credentials: RegisterCredentials) => registerUserRequest(credentials),
);

export const logout = createAsyncThunk("auth/logout", () => logoutUser());

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  ({ userId, data }: { userId: string; data: UpdateProfileDto }) =>
    updateUserProfile(userId, data),
);

export const updateCustomerProfile = createAsyncThunk(
  "auth/updateCustomerProfile",
  ({ customerId, data }: { customerId: string; data: UpdateCustomerDto }) =>
    updateCustomerProfileRequest(customerId, data),
);

export const updateWorkerProfile = createAsyncThunk(
  "auth/updateWorkerProfile",
  ({ workerId, data }: { workerId: string; data: UpdateWorkerDto }) =>
    updateWorkerProfileRequest(workerId, data),
);
