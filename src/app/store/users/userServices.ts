import { removeStoredAuthToken } from "../auth/authServices";
import {
  AuthState,
  CustomerProfile,
  LoginCredentials,
  RegisterCredentials,
  UpdateCustomerDto,
  UpdateProfileDto,
  UpdateWorkerDto,
  User,
  WorkerProfile,
} from "./user.types";

const mockUsers: User[] = [
  {
    id: "user-1",
    name: "Kasun Perera",
    email: "kasun@example.com",
    phone: "+94771234567",
    avatar: "https://i.pravatar.cc/300?img=12",
    role: "worker",
    createdAt: "2024-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
  },
  {
    id: "user-2",
    name: "Nimal Fernando",
    email: "nimal@example.com",
    phone: "+94772345678",
    avatar: "https://i.pravatar.cc/300?img=13",
    role: "worker",
    createdAt: "2024-01-02T00:00:00Z",
    updatedAt: "2024-01-02T00:00:00Z",
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
  },
  {
    id: "user-customer-1",
    name: "Priyanka Silva",
    email: "priyanka@example.com",
    phone: "+94773456789",
    avatar: "https://i.pravatar.cc/300?img=20",
    role: "customer",
    createdAt: "2024-01-03T00:00:00Z",
    updatedAt: "2024-01-03T00:00:00Z",
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
  },
];

const mockCustomerProfile: CustomerProfile = {
  id: "customer-1",
  userId: "user-customer-1",
  user: mockUsers[2],
  address: {
    street: "123 Main Street",
    city: "Colombo",
    district: "Colombo",
    coordinates: { lat: 6.9271, lng: 79.8612 },
  },
  preferences: {
    categories: ["plumbing", "electrical", "cleaning"],
    notifications: true,
    language: "en",
  },
  totalJobsPosted: 15,
  totalSpent: 250000,
  averageRating: 4.8,
};

const mockWorkerProfile: WorkerProfile = {
  id: "worker-1",
  userId: "user-1",
  user: mockUsers[0],
  profession: "Plumber",
  category: "plumbing",
  rating: 4.9,
  totalJobs: 128,
  verified: true,
  location: {
    district: "Colombo",
    city: "Nugegoda",
    address: "45 Lake Road, Nugegoda",
    coordinates: { lat: 6.8707, lng: 79.8856 },
  },
  services: [],
  experience: 8,
  availability: {
    status: "available",
    schedule: [
      "Monday-Friday: 8:00 AM - 6:00 PM",
      "Saturday: 8:00 AM - 2:00 PM",
    ],
  },
  hourlyRate: 1500,
  description:
    "Experienced plumber with over 8 years of experience in residential and commercial plumbing.",
  skills: [
    "Pipe installation",
    "Leak detection",
    "Bathroom fitting",
    "Water heating systems",
  ],
  certifications: ["Licensed Plumber", "Safety Certified"],
  languages: ["Sinhala", "English", "Tamil"],
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

export const initialUserState: AuthState = {
  user: mockUsers[0],
  customerProfile: null,
  workerProfile: mockWorkerProfile,
  isAuthenticated: true,
  isLoading: false,
  error: null,
  token: "mock-token-123456",
};

export async function loginUser(
  credentials: LoginCredentials,
): Promise<{
  user: User;
  token: string;
  customerProfile: CustomerProfile | null;
  workerProfile: WorkerProfile | null;
}> {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const user = mockUsers.find((item) => item.email === credentials.email);
  if (!user) throw new Error("Invalid credentials");

  return {
    user,
    token: `mock-token-${Date.now()}`,
    customerProfile: user.role === "customer" ? mockCustomerProfile : null,
    workerProfile: user.role === "worker" ? mockWorkerProfile : null,
  };
}

export async function registerUser(
  credentials: RegisterCredentials,
): Promise<{
  user: User;
  token: string;
  customerProfile: CustomerProfile | null;
  workerProfile: WorkerProfile | null;
}> {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const user: User = {
    id: `user-${Date.now()}`,
    name: credentials.name,
    email: credentials.email,
    phone: credentials.phone,
    role: credentials.role,
    avatar: `https://i.pravatar.cc/300?img=${Math.floor(Math.random() * 70)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isVerified: false,
    emailVerified: false,
    phoneVerified: false,
  };
  mockUsers.push(user);

  return {
    user,
    token: `mock-token-${Date.now()}`,
    customerProfile:
      user.role === "customer"
        ? {
            id: `customer-${Date.now()}`,
            userId: user.id,
            user,
            totalJobsPosted: 0,
            totalSpent: 0,
            averageRating: 0,
          }
        : null,
    workerProfile:
      user.role === "worker"
        ? {
            id: `worker-${Date.now()}`,
            userId: user.id,
            user,
            profession: "",
            category: "",
            rating: 0,
            totalJobs: 0,
            verified: false,
            location: { district: "", city: "" },
            services: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : null,
  };
}

export async function logoutUser(): Promise<null> {
  await removeStoredAuthToken();
  return null;
}

export async function updateUserProfile(
  userId: string,
  data: UpdateProfileDto,
): Promise<User> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  const index = mockUsers.findIndex((item) => item.id === userId);
  if (index === -1) throw new Error("User not found");

  mockUsers[index] = {
    ...mockUsers[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  return mockUsers[index];
}

export async function updateCustomerProfile(
  _customerId: string,
  data: UpdateCustomerDto,
): Promise<CustomerProfile> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { ...mockCustomerProfile, ...data };
}

export async function updateWorkerProfile(
  _workerId: string,
  data: UpdateWorkerDto,
): Promise<WorkerProfile> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { ...mockWorkerProfile, ...data, updatedAt: new Date().toISOString() };
}
