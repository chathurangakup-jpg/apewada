import { getAllJobs, HomeJob } from "../home/homeServices";
import { Job, JobFilters, JobResponse } from "./job.types";

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e";

const normalizeStatus = (status?: string): Job["status"] => {
  switch (status?.toLowerCase()) {
    case "assigned":
      return "assigned";
    case "in_progress":
    case "in progress":
      return "in_progress";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      return "open";
  }
};

function toJob(job: HomeJob): Job {
  return {
    id: job.id,
    title: job.title ?? job.name ?? "Untitled Job",
    description: job.description ?? "",
    image: job.image ?? job.images?.[0] ?? DEFAULT_IMAGE,
    category:
      typeof job.category === "string"
        ? job.category
        : (job.category?.nameEn ?? job.categoryNameEn ?? "General"),
    budget: job.budget ?? 0,
    location: {
      district: job.location?.district ?? job.district ?? "",
      city: job.location?.city ?? job.city ?? "",
    },
    clientId: job.customerId ?? job.clientId ?? "",
    status: normalizeStatus(job.status),
    createdAt: job.createdAt ?? "",
    updatedAt: job.updatedAt ?? "",
  };
}

function matchesFilters(job: Job, filters: JobFilters): boolean {
  const search = filters.search?.trim().toLowerCase();
  const matchesSearch =
    !search ||
    [job.title, job.description, job.category]
      .join(" ")
      .toLowerCase()
      .includes(search);

  return (
    (!filters.category ||
      job.category.toLowerCase() === filters.category.toLowerCase()) &&
    (!filters.district || job.location.district === filters.district) &&
    (!filters.city ||
      job.location.city.toLowerCase().includes(filters.city.toLowerCase())) &&
    (!filters.status || job.status === filters.status) &&
    (!matchesSearch ? false : true) &&
    (filters.minBudget === undefined || job.budget >= filters.minBudget) &&
    (filters.maxBudget === undefined || job.budget <= filters.maxBudget)
  );
}

function sortJobs(jobs: Job[], filters: JobFilters): Job[] {
  if (!filters.sortBy) return jobs;

  const direction = filters.sortOrder === "asc" ? 1 : -1;
  return jobs.sort((first, second) => {
    const firstValue = first[filters.sortBy!];
    const secondValue = second[filters.sortBy!];

    if (typeof firstValue === "number" && typeof secondValue === "number") {
      return (firstValue - secondValue) * direction;
    }

    return String(firstValue).localeCompare(String(secondValue)) * direction;
  });
}

export async function getJobs(
  token: string,
  filters: JobFilters = {},
): Promise<JobResponse> {
  const allJobs = (await getAllJobs(token)).map(toJob);
  const filteredJobs = sortJobs(
    allJobs.filter((job) => matchesFilters(job, filters)),
    filters,
  );
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 10;
  const start = (page - 1) * limit;

  return {
    jobs: filteredJobs.slice(start, start + limit),
    total: filteredJobs.length,
    page,
    limit,
    totalPages: Math.ceil(filteredJobs.length / limit),
  };
}
