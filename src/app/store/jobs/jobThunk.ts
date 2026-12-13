import { createAsyncThunk } from "@reduxjs/toolkit";
import { loginAsGuest } from "../auth/authServices";
import { getSavedSessionToken } from "../profile/profileServices";
import { JobFilters, JobResponse } from "./job.types";
import { getJobs } from "./jobServices";

type ApiAuthState = {
  apiAuth?: {
    token?: string | null;
  };
};

const getTokenFromState = (state: unknown) =>
  (state as ApiAuthState).apiAuth?.token ?? null;

async function requireJobsToken(getState: () => unknown): Promise<string> {
  const token = getTokenFromState(getState()) ?? (await getSavedSessionToken());
  return token ?? (await loginAsGuest()).token;
}

export const fetchJobs = createAsyncThunk<
  JobResponse,
  JobFilters | undefined,
  { rejectValue: string }
>("jobs/fetchJobs", async (filters, { getState, rejectWithValue }) => {
  try {
    return await getJobs(await requireJobsToken(getState), filters);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Unable to load jobs",
    );
  }
});
