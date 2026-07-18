/** Client-safe jobs-board constants/types (no server-only imports). */

export type JobStatus = "open" | "awarded" | "funded" | "closed";
export type JobApplicationStatus = "pending" | "accepted" | "declined";

export interface JobPost {
  id: string;
  title: string;
  description: string;
  category: string;
  budgetMin: number;
  budgetMax: number;
  deadline?: string;
  status: JobStatus;
  clientId: string;
  clientName: string;
  awardedTo?: string;
  applicationCount: number;
  createdAt?: number;
}

export interface JobApplication {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorHandle?: string;
  price: number;
  days?: number;
  message: string;
  status: JobApplicationStatus;
  createdAt?: number;
}

export const JOB_CATEGORIES = [
  "Plugin development",
  "Mod development",
  "3D modeling",
  "Building & worlds",
  "Server setup",
  "Other",
] as const;
