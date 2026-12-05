export type BookingRole = "CUSTOMER" | "WORKER";

export interface BookingPerson {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  avatarPath?: string | null;
}

export interface WorkerCustomerDetails {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  avatarPath?: string | null;
  user?: BookingPerson | null;
  account?: BookingPerson | null;
  address?: string | null;
  district?: string | null;
  city?: string | null;
  venue?: string | null;
  profile?: {
    address?: string | null;
    district?: string | null;
    city?: string | null;
    venue?: string | null;
  } | null;
  customerProfile?: {
    address?: string | null;
    district?: string | null;
    city?: string | null;
    venue?: string | null;
  } | null;
  bookingRequests?: Booking[];
}

export interface Booking {
  id: string;
  customerId?: string;
  workerId?: string;
  jobId?: string | null;
  scheduledDate?: string;
  startTime?: string | null;
  endTime?: string | null;
  description?: string | null;
  budget?: number | string | null;
  jobBudget?: number | string | null;
  status: string;
  reviewStatus?: boolean;
  confirmedAt?: string | null;
  cancellationReason?: string | null;
  jobTitle?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  workerName?: string | null;
  workerPhone?: string | null;
  workerAvatarPath?: string | null;
  customer?: BookingPerson;
  worker?: BookingPerson;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBookingPayload {
  workerId: string;
  scheduledDate: string;
  startTime?: string;
  endTime?: string;
  description: string;
  budget: number;
  jobId?: string;
}

export interface RespondToBookingPayload {
  bookingId: string;
  decision: "ACCEPT" | "REJECT";
  scheduledDate?: string;
  startTime?: string;
  endTime?: string;
}

export interface UpdateBookingStatusPayload {
  bookingId: string;
  status: "IN_PROGRESS" | "COMPLETED";
}

export interface ReviewBookingPayload {
  bookingId: string;
  rating: number;
  comment?: string;
}

export interface BookingReviewResult {
  bookingId: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

function normalizeScheduledDate(value?: string): string | undefined {
  if (!value || /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function normalizeBooking(booking: Booking): Booking {
  return {
    ...booking,
    scheduledDate: normalizeScheduledDate(booking.scheduledDate),
  };
}

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "https://api.yourdomain.com"
).replace(/\/+$/, "");

async function request<T>(
  token: string,
  path: string,
  method: "GET" | "POST" | "PATCH",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = (await response
    .json()
    .catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !result?.success || result.data === undefined) {
    throw new Error(
      result?.message ||
        `Request failed (${response.status}). Please try again.`,
    );
  }

  return result.data;
}

export async function getBookings(
  token: string,
  role: BookingRole,
): Promise<Booking[]> {
  const path =
    role === "CUSTOMER"
      ? "/api/customer/bookings"
      : "/api/worker/booking-requests";
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: "Bearer " + token,
    },
  });
  const result = (await response.json().catch(() => null)) as
    | (ApiResponse<{
        bookings?: Booking[];
        requests?: Booking[];
      }> & {
        bookings?: Booking[];
        requests?: Booking[];
      })
    | null;

  if (!response.ok || !result || result.success === false) {
    throw new Error(
      result?.message ||
        `Request failed (${response.status}). Please try again.`,
    );
  }

  const data = result.data ?? result;
  const bookings = data.requests ?? data.bookings;
  if (!Array.isArray(bookings)) {
    throw new Error("The booking response did not include a requests list.");
  }

  return bookings.map((booking) => normalizeBooking({
    ...booking,
    customer: booking.customer ?? {
      id: booking.customerId,
      name: booking.customerName ?? undefined,
      phone: booking.customerPhone ?? undefined,
    },
    worker: booking.worker ?? {
      id: booking.workerId,
      name: booking.workerName ?? undefined,
      phone: booking.workerPhone ?? undefined,
      avatarPath: booking.workerAvatarPath,
    },
  }));
}

export async function getWorkerCustomerDetails(
  token: string,
  customerId: string,
): Promise<WorkerCustomerDetails> {
  const data = await request<{ customer?: WorkerCustomerDetails }>(
    token,
    `/api/worker/customers/${encodeURIComponent(customerId)}`,
    "GET",
  );
  if (!data.customer) {
    throw new Error("The customer response did not include customer details.");
  }
  return data.customer;
}

export async function createBooking(
  token: string,
  payload: CreateBookingPayload,
): Promise<Booking> {
  const data = await request<{ booking?: Booking }>(
    token,
    "/api/customer/bookings",
    "POST",
    payload,
  );
  if (!data.booking) {
    throw new Error("The booking response did not include a booking.");
  }
  return normalizeBooking(data.booking);
}

export async function respondToBooking(
  token: string,
  { bookingId, ...payload }: RespondToBookingPayload,
): Promise<Booking> {
  const data = await request<{ booking?: Booking }>(
    token,
    `/api/worker/bookings/${encodeURIComponent(bookingId)}/respond`,
    "PATCH",
    payload,
  );
  console.log("Respond to booking response:", data);
  if (!data.booking) throw new Error("The response did not include a booking.");
  return normalizeBooking(data.booking);
}

export async function updateBookingStatus(
  token: string,
  { bookingId, status }: UpdateBookingStatusPayload,
): Promise<Booking> {
  const data = await request<{ booking?: Booking }>(
    token,
    `/api/worker/bookings/${encodeURIComponent(bookingId)}/status`,
    "PATCH",
    { status },
  );
  if (!data.booking) throw new Error("The response did not include a booking.");
  return data.booking;
}

export async function reviewBooking(
  token: string,
  { bookingId, rating, comment }: ReviewBookingPayload,
): Promise<BookingReviewResult> {
  const data = await request<{
    review?: { bookingId?: string };
    booking?: Booking;
  }>(
    token,
    `/api/customer/bookings/${encodeURIComponent(bookingId)}/review`,
    "POST",
    { rating, ...(comment ? { comment } : {}) },
  );
  const reviewedBookingId = data.review?.bookingId ?? data.booking?.id;
  if (!reviewedBookingId) {
    throw new Error("The review response did not include a booking ID.");
  }
  return { bookingId: reviewedBookingId };
}

export async function cancelBooking(
  token: string,
  role: BookingRole,
  bookingId: string,
  reason: string,
): Promise<Booking> {
  const prefix = role === "CUSTOMER" ? "customer" : "worker";
  const data = await request<{ booking?: Booking }>(
    token,
    `/api/${prefix}/bookings/${encodeURIComponent(bookingId)}/cancel`,
    "PATCH",
    { reason },
  );
  if (!data.booking) throw new Error("The response did not include a booking.");
  return data.booking;
}
