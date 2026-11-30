export interface WorkerReview {
  id: string;
  jobId: string;
  jobTitle: string;
  customerName: string;
  rating: number;
  comment: string;
  bookingDescription?: string;
  createdAt: string;
}
