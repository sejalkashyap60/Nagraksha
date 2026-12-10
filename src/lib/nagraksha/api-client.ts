/**
 * NAGRAKSHA Frontend API Client & State Synchronizer
 * Connects frontend UI to real backend endpoints with session token handling and real-time polling sync.
 */

import { readSession, saveSession, clearSession } from "./session";
import type { RiskLevel, UserRole } from "./types";

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  area: string;
  status?: "active" | "suspended" | undefined;
}

export interface ApiIncident {
  id: string;
  type: string;
  area: string;
  detectedBy: "CCTV AI" | "Citizen Report" | "SOS" | "Patrol";
  confidence: number;
  severity: RiskLevel;
  status: "new" | "acknowledged" | "assigned" | "dispatched" | "in-progress" | "resolved";
  time: string;
  timestamp: number;
  camera?: string | undefined;
  summary: string;
  assignedUnit?: string | undefined;
  assignedOfficer?: string | undefined;
  isSimulated: boolean;
  timeline: {
    timestamp: string;
    action: string;
    actor: string;
    role?: string | undefined;
    note?: string | undefined;
  }[];
  evidence: {
    id: string;
    type: string;
    title: string;
    url: string;
    camera: string;
    captureTime: string;
    source: string;
    isSimulated: boolean;
  }[];
  notes?: string | undefined;
}

export interface ApiCamera {
  id: string;
  label: string;
  area: string;
  lat: number;
  lng: number;
  status: "online" | "offline" | "degraded";
  modules: string[];
  crowd: number;
  uptime: number;
  sampleVideoType?: "traffic" | "crowd" | "pedestrian" | "staged_incident" | undefined;
  hasActiveIncident?: boolean | undefined;
}

export interface ApiCitizenReport {
  id: string;
  citizenEmail: string;
  citizenName: string;
  title: string;
  area: string;
  media: "image" | "video" | "none";
  status: "submitted" | "verified" | "resolved";
  time: string;
  timestamp: number;
  description: string;
  reviewNotes?: string | undefined;
  linkedIncidentId?: string | undefined;
}

export interface ApiSosRequest {
  id: string;
  citizenEmail: string;
  citizenName: string;
  area: string;
  time: string;
  timestamp: number;
  status: "pending" | "acknowledged" | "resolved";
  mode: "general" | "women-safety";
  coords: [number, number];
  linkedIncidentId?: string | undefined;
}

export interface ApiPatrolUnit {
  id: string;
  callSign: string;
  area: string;
  officers: number;
  status: "available" | "en-route" | "on-scene";
  assignedIncidentId?: string | undefined;
}

export interface ApiAuditLog {
  id: string;
  actor: string;
  action: string;
  time: string;
  timestamp: number;
  severity: "info" | "warning" | "critical";
}

function getAuthHeaders(): Record<string, string> {
  const session = readSession();
  const token = session?.token;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
    headers["x-session-token"] = token;
  }
  return headers;
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers as Record<string, string> | undefined),
  };

  const res = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }
  return data as T;
}

export const nagrakshaApi = {
  // Auth
  async register(name: string, email: string, pass: string, confirmPass: string) {
    const data = await apiFetch<{ success: boolean; token: string; user: ApiUser }>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ name, email, password: pass, confirmPassword: confirmPass }),
      },
    );
    saveSession({
      name: data.user.name,
      email: data.user.email,
      role: data.user.role,
      token: data.token,
    });
    return data;
  },

  async login(email: string, pass: string) {
    const data = await apiFetch<{ success: boolean; token: string; user: ApiUser }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password: pass }),
      },
    );
    saveSession({
      name: data.user.name,
      email: data.user.email,
      role: data.user.role,
      token: data.token,
    });
    return data;
  },

  async logout() {
    try {
      await apiFetch<{ success: boolean }>("/api/auth/logout", { method: "POST" });
    } finally {
      clearSession();
    }
  },

  async getCurrentUser() {
    return apiFetch<{ success: boolean; user: ApiUser }>("/api/auth/me");
  },

  // Incidents
  async getIncidents(params?: {
    type?: string | undefined;
    severity?: string | undefined;
    area?: string | undefined;
    status?: string | undefined;
    includeDemo?: boolean | undefined;
  }) {
    const query = new URLSearchParams();
    if (params?.type && params.type !== "all") query.set("type", params.type);
    if (params?.severity && params.severity !== "all") query.set("severity", params.severity);
    if (params?.area && params.area !== "all") query.set("area", params.area);
    if (params?.status && params.status !== "all") query.set("status", params.status);
    if (params?.includeDemo !== undefined) query.set("includeDemo", String(params.includeDemo));

    const qs = query.toString() ? `?${query.toString()}` : "";
    return apiFetch<{ success: boolean; incidents: ApiIncident[] }>(`/api/incidents${qs}`);
  },

  async updateIncidentStatus(id: string, status: string, notes?: string, assignedUnit?: string) {
    const res = await apiFetch<{ success: boolean; incident: ApiIncident }>(
      `/api/incidents/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, notes, assignedUnit }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // Modular AI detection
  async triggerDetection(
    cameraId: string,
    category: "weapon" | "snatching" | "violence" | "crowd",
  ) {
    const res = await apiFetch<{ success: boolean; incident: ApiIncident; message: string }>(
      "/api/detection/simulate",
      {
        method: "POST",
        body: JSON.stringify({ cameraId, category }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // Cameras
  async getCameras() {
    return apiFetch<{ success: boolean; cameras: ApiCamera[] }>("/api/cameras");
  },

  async updateCameraStatus(id: string, status: "online" | "offline" | "degraded") {
    const res = await apiFetch<{ success: boolean; camera: ApiCamera }>(
      `/api/cameras/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // Citizen Reports
  async getCitizenReports() {
    return apiFetch<{ success: boolean; reports: ApiCitizenReport[] }>("/api/citizen/reports");
  },

  async submitCitizenReport(data: {
    title: string;
    area: string;
    media: "image" | "video" | "none";
    description: string;
  }) {
    const res = await apiFetch<{ success: boolean; report: ApiCitizenReport }>(
      "/api/citizen/reports",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  async updateCitizenReport(
    id: string,
    status: "submitted" | "verified" | "resolved",
    reviewNotes?: string,
    linkedIncidentId?: string,
  ) {
    const res = await apiFetch<{ success: boolean; report: ApiCitizenReport }>(
      `/api/citizen/reports/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, reviewNotes, linkedIncidentId }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // SOS
  async getSosRequests() {
    return apiFetch<{ success: boolean; sos: ApiSosRequest[] }>("/api/citizen/sos");
  },

  async submitSos(area: string, mode: "general" | "women-safety", coords?: [number, number]) {
    const res = await apiFetch<{ success: boolean; sos: ApiSosRequest; incident: ApiIncident }>(
      "/api/citizen/sos",
      {
        method: "POST",
        body: JSON.stringify({ area, mode, coords }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  async updateSosStatus(id: string, status: "pending" | "acknowledged" | "resolved") {
    const res = await apiFetch<{ success: boolean; sos: ApiSosRequest }>(`/api/citizen/sos/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // Patrol Units
  async getPatrolUnits() {
    return apiFetch<{ success: boolean; units: ApiPatrolUnit[] }>("/api/patrol/units");
  },

  async updatePatrolUnit(
    id: string,
    status: "available" | "en-route" | "on-scene",
    incidentId?: string,
  ) {
    const res = await apiFetch<{ success: boolean; unit: ApiPatrolUnit }>(
      `/api/patrol/units/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status, incidentId }),
      },
    );
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  // Admin
  async getAdminUsers() {
    return apiFetch<{ success: boolean; users: ApiUser[] }>("/api/admin/users");
  },

  async createAdminUser(data: {
    name: string;
    email: string;
    role: UserRole;
    area: string;
    pass: string;
  }) {
    const res = await apiFetch<{ success: boolean; user: ApiUser }>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  async updateAdminUserStatus(id: string, status: "active" | "suspended") {
    const res = await apiFetch<{ success: boolean; user: ApiUser }>(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    window.dispatchEvent(new CustomEvent("nagraksha-sync"));
    return res;
  },

  async getAuditLogs() {
    return apiFetch<{ success: boolean; logs: ApiAuditLog[] }>("/api/admin/logs");
  },

  async getSystemHealth() {
    return apiFetch<{ success: boolean; health: Record<string, unknown> }>("/api/admin/health");
  },

  async getAnalytics(includeDemo = true) {
    return apiFetch<{ success: boolean; analytics: Record<string, unknown> }>(
      `/api/analytics?includeDemo=${includeDemo}`,
    );
  },

  async exportBackup() {
    return apiFetch<{ success: boolean; backup: Record<string, unknown> }>("/api/admin/export");
  },
};
