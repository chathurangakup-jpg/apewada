// store/jobs/jobSelectors.ts
import { RootState } from "../store";

export const selectAllJobs = (state: RootState) => state.jobs.jobs;
export const selectIsLoadingJobs = (state: RootState) => state.jobs.isLoading;
export const selectJobsError = (state: RootState) => state.jobs.error;
