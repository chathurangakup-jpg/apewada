import { getAllWorkers as getHomeWorkers } from "../home/homeServices";
import type { HomeWorker } from "../home/homeServices";
import {
  Worker,
  WorkerFilters,
  WorkerResponse,
} from "./worker.types";

export interface WorkerQuotationPayload {
  proposedBudget: number;
  message: string;
  proposedDate: string;
}

export interface WorkerJobRequest {
  id: string;
  jobId: string;
  workerId: string;
  workerName: string;
  workerAvatarPath?: string | null;
  workerBio?: string | null;
  experienceYears?: number | null;
  averageRating?: number | null;
  reviewCount?: number | null;
  proposedBudget: string | number;
  message: string;
  proposedDate: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: {
    requests?: WorkerJobRequest[];
  };
}

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://api.yourdomain.com"
).replace(/\/+$/, "");

export async function submitWorkerQuotation(
  token: string,
  jobId: string,
  quotation: WorkerQuotationPayload,
): Promise<void> {
  const response = await fetch(
    `${BASE_URL}/api/worker/jobs/${encodeURIComponent(jobId)}/requests`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(quotation),
    },
  );
  const result = (await response.json().catch(() => null)) as
    | ApiResponse
    | null;

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
        `Unable to submit your quotation (${response.status}). Please try again.`,
    );
  }
}

async function updatePendingWorkerQuotation(
  token: string,
  jobId: string,
  method: "PATCH" | "DELETE",
  quotation?: WorkerQuotationPayload,
): Promise<void> {
  const response = await fetch(
    `${BASE_URL}/api/worker/jobs/${encodeURIComponent(jobId)}/requests`,
    {
      method,
      headers: {
        Accept: "application/json",
        ...(quotation ? { "Content-Type": "application/json" } : {}),
        Authorization: "Bearer " + token,
      },
      ...(quotation ? { body: JSON.stringify(quotation) } : {}),
    },
  );
  const result = (await response.json().catch(() => null)) as
    | ApiResponse
    | null;

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
        `Unable to ${method === "PATCH" ? "update" : "withdraw"} your quotation (${response.status}).`,
    );
  }
}

export function editWorkerQuotation(
  token: string,
  jobId: string,
  quotation: WorkerQuotationPayload,
): Promise<void> {
  return updatePendingWorkerQuotation(token, jobId, "PATCH", quotation);
}

export function withdrawWorkerQuotation(
  token: string,
  jobId: string,
): Promise<void> {
  return updatePendingWorkerQuotation(token, jobId, "DELETE");
}

export async function getWorkerJobRequests(
  token: string,
  jobId: string,
): Promise<WorkerJobRequest[]> {
  const response = await fetch(
    `${BASE_URL}/api/worker/jobs/${encodeURIComponent(jobId)}/requests`,
    {
      headers: {
        Accept: "application/json",
        Authorization: "Bearer " + token,
      },
    },
  );
  const result = (await response.json().catch(() => null)) as
    | ApiResponse
    | null;

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message ||
        `Unable to load your request for job ${jobId} (${response.status}).`,
    );
  }

  return result.data?.requests ?? [];
}

function toWorker(worker: HomeWorker): Worker {
  return {
    id: worker.id,
    userId: worker.user?.id ?? worker.id,
    user: {
      id: worker.user?.id ?? worker.id,
      name: worker.user?.name ?? worker.name,
      avatar: worker.user?.avatar ?? worker.avatarPath ?? undefined,
      email: worker.user?.email ?? undefined,
      phone: worker.user?.phone ?? undefined,
    },
    profession:
      worker.profession ??
      worker.categories.map((category) => category.nameEn).join(", ") ??
      "Worker",
    category: worker.categories[0]?.slug ?? "",
    rating: Number(worker.averageRating ?? worker.rating ?? 0),
    totalJobs: worker.totalJobs ?? 0,
    verified: worker.verified ?? false,
    location: {
      district: worker.district,
      city: worker.city,
      address: worker.location?.address,
    },
    services: (worker.services ?? []).map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      price: service.price,
      duration: service.duration,
    })),
    experience: worker.experience ?? worker.experienceYears,
    hourlyRate: worker.hourlyRate,
    description: worker.description ?? worker.bio ?? undefined,
    skills: worker.skills,
    certifications: worker.certifications,
    availability: worker.availability
      ? {
          status: worker.availability.status as
            | "available"
            | "busy"
            | "unavailable",
          schedule: worker.availability.schedule,
        }
      : undefined,
    createdAt: undefined,
    updatedAt: undefined,
  };
}

export async function getWorkers(
  token: string,
  filters: WorkerFilters = {},
): Promise<WorkerResponse> {
  const workers = (await getHomeWorkers(token)).map(toWorker);
  const search = filters.search?.trim().toLowerCase();
  const filtered = workers.filter((worker) => {
    const matchesSearch =
      !search ||
      [
        worker.user.name,
        worker.profession,
        worker.location.district,
        worker.location.city,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);

    return (
      (!filters.category ||
        worker.category.toLowerCase() === filters.category.toLowerCase()) &&
      (!filters.district ||
        worker.location.district === filters.district) &&
      (!filters.city ||
        worker.location.city
          .toLowerCase()
          .includes(filters.city.toLowerCase())) &&
      matchesSearch &&
      (filters.rating === undefined || worker.rating >= filters.rating) &&
      (filters.verified === undefined || worker.verified === filters.verified)
    );
  });
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 10;
  const start = (page - 1) * limit;

  return {
    workers: filtered.slice(start, start + limit),
    total: filtered.length,
    page,
    limit,
  };
}
