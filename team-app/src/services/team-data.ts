import { apiRequest } from "./auth";

export type JobStatus = "New" | "In Progress" | "Needs Approval" | "Completed" | "Cancelled By Worker";

export interface TeamJob {
  id: string;
  reference: string;
  type: string;
  projectName: string;
  location: string;
  status: JobStatus;
  manager?: { id: string; name: string } | null;
  isAllTeam: boolean;
  assigned: Array<{ id: string; name: string; initials?: string; color?: string }>;
  updated: string;
  date: string;
}

export interface TeamBuilding {
  id: string;
  name: string;
  address?: string | null;
  type: "ROOFING" | "HVAC" | "BOTH";
  client?: { id: string; name: string } | null;
  roofSectionCount: number;
  hvacUnitCount: number;
  totalRoofAreaSqFt: number;
}

export interface JobNote {
  id: string;
  authorId: string;
  author: string;
  text: string;
  editedAt: string | null;
  createdAt: string;
}

export interface JobDiaryEntry {
  id: string;
  author: string;
  text: string;
  time: string;
  color?: string;
  eventType?: string;
  metadata?: unknown;
}

export interface JobPhoto {
  id: string;
  filename: string;
  mimeType: string;
  category: "REPORT" | "WORK" | string;
  size: number;
  uploadedAt: string;
  updatedAt: string;
}

export interface JobAttachment {
  id: string;
  filename: string;
  mimeType: string;
  category: string;
  size: number;
  uploadedByName?: string;
  uploadedAt: string;
}

export interface TeamJobDetail extends TeamJob {
  buildingId?: string | null;
  clientId?: string | null;
  building?: { id: string; name: string; address?: string | null; type?: string; clientId?: string | null } | null;
  client?: string | null;
  managerId?: string | null;
  source?: string;
  reporter?: string | null;
  reporterRole?: string | null;
  reporterInitials?: string | null;
  description?: string | null;
  workNote?: string | null;
  completedAt?: string | null;
  completedById?: string | null;
  completedByName?: string | null;
  createdById?: string | null;
  createdByName?: string | null;
  diary: JobDiaryEntry[];
  notes: JobNote[];
  photos: JobPhoto[];
  attachments: JobAttachment[];
  leakDetails?: Record<string, unknown> | null;
  roofingPmDetails?: Record<string, unknown> | null;
  hvacPmVisit?: Record<string, unknown> | null;
  customDetails?: Record<string, unknown> | null;
}

interface ListResponse<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export async function getJobs() {
  return apiRequest<ListResponse<TeamJob>>("/jobs?page=1&limit=100&archived=false");
}

export async function getJob(reference: string) {
  return apiRequest<TeamJobDetail>(`/jobs/${encodeURIComponent(reference)}`);
}

export async function updateJob(reference: string, changes: { status: JobStatus }) {
  return apiRequest<TeamJobDetail>(`/jobs/${encodeURIComponent(reference)}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export async function addJobNote(reference: string, note: string) {
  return apiRequest<TeamJobDetail>(`/jobs/${encodeURIComponent(reference)}/diary`, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
}

export async function getBuildings() {
  return apiRequest<ListResponse<TeamBuilding>>("/buildings?page=1&limit=100&status=active");
}
