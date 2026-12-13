// store/workers/workerSelectors.ts
import { RootState } from "../store";
export const selectAllWorkers = (state: RootState) => state.worker.workers;
export const selectFeaturedWorkers = (state: RootState) => state.worker.workers;
export const selectWorkerById = (state: RootState, workerId: string) =>
  state.worker.workers.find((worker) => worker.id === workerId) ?? null;
export const selectIsLoadingWorkers = (state: RootState) =>
  state.worker.isLoadingWorkers;
export const selectIsLoadingFeatured = (state: RootState) =>
  state.worker.isLoadingWorkers;
export const selectWorkersError = (state: RootState) =>
  state.worker.workersError;

export const selectIsSubmittingWorkerQuotation = (state: RootState) =>
  state.worker.isSubmittingQuotation;

export const selectWorkerQuotationError = (state: RootState) =>
  state.worker.quotationError;

export const selectSubmittedQuotationJobIds = (state: RootState) =>
  state.worker.submittedQuotationJobIds;

export const selectMyWorkerJobRequests = (state: RootState) =>
  state.worker.myJobRequests;

export const selectIsLoadingMyWorkerJobRequests = (state: RootState) =>
  state.worker.isLoadingMyJobRequests;

export const selectMyWorkerJobRequestsError = (state: RootState) =>
  state.worker.myJobRequestsError;

export const selectUpdatingWorkerQuotationJobId = (state: RootState) =>
  state.worker.updatingQuotationJobId;

export const selectWithdrawingWorkerQuotationJobId = (state: RootState) =>
  state.worker.withdrawingQuotationJobId;
