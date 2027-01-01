import { ApiError, apiRequest } from "./auth";

export type JobStatus = "New" | "In Progress" | "Needs Approval" | "Completed" | "Cancelled By Worker";

export interface TeamJob {
  id: string;
  reference: string;
  type: string;
  projectName: string;
  location: string;
  buildingId?: string | null;
  building?: { id: string; name: string; address?: string | null; type?: string } | null;
  sectionId?: string | null;
  sectionName?: string | null;
  status: JobStatus;
  manager?: { id: string; name: string } | null;
  isAllTeam: boolean;
  assigned: Array<{ id: string; name: string; initials?: string; color?: string }>;
  updated: string;
  date: string;
  createdAt?: string;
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

export interface JobListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: JobStatus;
  type?: "Leak" | "Roofing PM" | "HVAC PM" | "Custom Assignment";
  buildingId?: string;
  sectionId?: string;
  assignment?: "all-team" | "assigned";
}

export async function getJobs(query: JobListQuery = {}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? 20),
    archived: "false",
  });
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.status) params.set("status", query.status);
  if (query.type) params.set("type", query.type);
  if (query.buildingId) params.set("buildingId", query.buildingId);
  if (query.sectionId) params.set("sectionId", query.sectionId);
  if (query.assignment) params.set("assignment", query.assignment);
  return apiRequest<ListResponse<TeamJob>>(`/jobs?${params.toString()}`);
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

export interface TeamRoofSection {
  id: string;
  label: string;
  building: { id: string; name: string };
}

export interface TeamHvacUnit {
  id: string;
  name: string;
  building: { id: string; name: string };
}

export async function getRoofSections(buildingId?: string) {
  const params = new URLSearchParams({ page: "1", limit: "100", status: "active" });
  if (buildingId) params.set("buildingId", buildingId);
  return apiRequest<ListResponse<TeamRoofSection>>(`/roof-sections?${params.toString()}`);
}

export async function getHvacUnits(buildingId?: string) {
  const params = new URLSearchParams({ page: "1", limit: "100", status: "active" });
  if (buildingId) params.set("buildingId", buildingId);
  return apiRequest<ListResponse<TeamHvacUnit>>(`/hvac-units?${params.toString()}`);
}

export type DashboardTrade = "ROOFING" | "HVAC";

export interface TeamHomeActivity {
  id: string;
  reference: string;
  type: string;
  projectName: string;
  buildingName: string | null;
  sectionName: string | null;
  author: string;
  text: string;
  eventType: string;
  timestamp: string;
}

export interface WorkerHomeSummary {
  generatedAt: string;
  role: "WORKER";
  trade: DashboardTrade;
  counts: { toDo: number; inProgress: number; done: number; totalAssignments: number };
  recentActivity: TeamHomeActivity[];
}

export interface ManagerHomeSummary {
  generatedAt: string;
  role: "MANAGER";
  trade: DashboardTrade;
  counts: { allJobs: number; inProgress: number; needsApproval: number };
  recentActivity: TeamHomeActivity[];
}

export type TeamHomeSummary = WorkerHomeSummary | ManagerHomeSummary;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeCount(value: unknown): number {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value)
      : 0;
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

function safeText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeHomeActivity(value: unknown, index: number): TeamHomeActivity | null {
  if (!isRecord(value)) return null;
  const reference = safeText(value.reference).trim();
  const timestamp = safeText(value.timestamp);
  if (!reference || !timestamp) return null;

  return {
    id: safeText(value.id, `${reference}-${timestamp}-${index}`),
    reference,
    type: safeText(value.type, "Job"),
    projectName: safeText(value.projectName),
    buildingName: typeof value.buildingName === "string" ? value.buildingName : null,
    sectionName: typeof value.sectionName === "string" ? value.sectionName : null,
    author: safeText(value.author, "Team member"),
    text: safeText(value.text, "Job updated"),
    eventType: safeText(value.eventType, "JOB_UPDATED"),
    timestamp,
  };
}

export async function getHomeSummary(trade: DashboardTrade): Promise<TeamHomeSummary> {
  const payload = await apiRequest<unknown>(`/jobs/home-summary?trade=${trade}`);

  // Accept both the API's direct response and a conventional { data: ... } envelope.
  const response = isRecord(payload) && isRecord(payload.data) ? payload.data : payload;
  if (!isRecord(response)) {
    throw new ApiError("The dashboard returned an invalid response. Please retry.");
  }

  const rawCounts = isRecord(response.counts) ? response.counts : {};
  const recentActivity = Array.isArray(response.recentActivity)
    ? response.recentActivity
        .map((entry, index) => normalizeHomeActivity(entry, index))
        .filter((entry): entry is TeamHomeActivity => entry !== null)
    : [];
  const common = {
    generatedAt: safeText(response.generatedAt, new Date().toISOString()),
    trade: response.trade === "HVAC" ? "HVAC" as const : trade,
    recentActivity,
  };

  if (response.role === "MANAGER") {
    return {
      ...common,
      role: "MANAGER",
      counts: {
        allJobs: safeCount(rawCounts.allJobs),
        inProgress: safeCount(rawCounts.inProgress),
        needsApproval: safeCount(rawCounts.needsApproval),
      },
    };
  }

  if (response.role === "WORKER") {
    return {
      ...common,
      role: "WORKER",
      counts: {
        toDo: safeCount(rawCounts.toDo),
        inProgress: safeCount(rawCounts.inProgress),
        done: safeCount(rawCounts.done),
        totalAssignments: safeCount(rawCounts.totalAssignments),
      },
    };
  }

  throw new ApiError("The dashboard response did not include a valid Team App role.");
}
