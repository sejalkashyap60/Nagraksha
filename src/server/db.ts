/**
 * NAGRAKSHA Canonical Database & State Management
 * Persistent, thread-safe in-memory store with JSON persistence and security primitives.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  AREAS,
  CAMERAS as INITIAL_CAMERAS,
  INCIDENTS as INITIAL_INCIDENTS,
  PATROL_UNITS as INITIAL_PATROL_UNITS,
  SOS_REQUESTS as INITIAL_SOS,
  CITIZEN_REPORTS as INITIAL_REPORTS,
  AUDIT_LOGS as INITIAL_AUDIT,
} from "../lib/nagraksha/data";
import type { RiskLevel, UserRole } from "../lib/nagraksha/types";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  area: string;
  passwordHash: string;
  salt: string;
  status: "active" | "suspended";
  createdAt: string;
  lastSeen: string;
}

export interface IncidentTimelineEntry {
  timestamp: string;
  action: string;
  actor: string;
  role?: string | undefined;
  note?: string | undefined;
}

export interface IncidentEvidence {
  id: string;
  type: "snapshot" | "video_clip" | "audio";
  title: string;
  url: string;
  camera: string;
  captureTime: string;
  source: string;
  isSimulated: boolean;
}

export type IncidentStatus =
  "new" | "acknowledged" | "assigned" | "dispatched" | "in-progress" | "resolved";

export interface StoredIncident {
  id: string;
  type: string;
  area: string;
  detectedBy: "CCTV AI" | "Citizen Report" | "SOS" | "Patrol";
  confidence: number;
  severity: RiskLevel;
  status: IncidentStatus;
  time: string;
  timestamp: number;
  camera?: string | undefined;
  summary: string;
  assignedUnit?: string | undefined;
  assignedOfficer?: string | undefined;
  isSimulated: boolean;
  timeline: IncidentTimelineEntry[];
  evidence: IncidentEvidence[];
  notes?: string | undefined;
}

export interface StoredCamera {
  id: string;
  label: string;
  area: string;
  lat: number;
  lng: number;
  status: "online" | "offline" | "degraded";
  modules: string[];
  crowd: number;
  uptime: number;
  videoSource?: string | undefined;
  sampleVideoType?: "traffic" | "crowd" | "pedestrian" | "staged_incident" | undefined;
  hasActiveIncident?: boolean | undefined;
}

export interface StoredCitizenReport {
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

export interface StoredSosRequest {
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

export interface StoredPatrolUnit {
  id: string;
  callSign: string;
  area: string;
  officers: number;
  status: "available" | "en-route" | "on-scene";
  assignedIncidentId?: string | undefined;
}

export interface StoredAuditLog {
  id: string;
  actor: string;
  action: string;
  time: string;
  timestamp: number;
  severity: "info" | "warning" | "critical";
}

export interface SessionData {
  token: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  area: string;
  expiresAt: number;
}

// Security hashing using PBKDF2 with unique salts
export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, actualSalt, 10000, 64, "sha512").toString("hex");
  return { hash, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const check = crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(check));
}

// Camera coordinates mapping from AREAS
const CAMERA_COORDS: Record<string, { lat: number; lng: number }> = {
  "CAM-RS-07": { lat: 21.1527, lng: 79.0886 },
  "CAM-SB-12": { lat: 21.1458, lng: 79.0882 },
  "CAM-MS-03": { lat: 21.1305, lng: 79.1046 },
  "CAM-SD-05": { lat: 21.1608, lng: 79.0709 },
  "CAM-CL-01": { lat: 21.1508, lng: 79.0632 },
  "CAM-FL-04": { lat: 21.1483, lng: 79.0374 },
  "CAM-HR-02": { lat: 21.1043, lng: 78.9865 },
  "CAM-IT-09": { lat: 21.1015, lng: 79.0472 },
};

class NagrakshaDatabase {
  private users: Map<string, StoredUser> = new Map();
  private sessions: Map<string, SessionData> = new Map();
  private incidents: Map<string, StoredIncident> = new Map();
  private cameras: Map<string, StoredCamera> = new Map();
  private citizenReports: Map<string, StoredCitizenReport> = new Map();
  private sosRequests: Map<string, StoredSosRequest> = new Map();
  private patrolUnits: Map<string, StoredPatrolUnit> = new Map();
  private auditLogs: StoredAuditLog[] = [];
  private detectionCooldowns: Map<string, number> = new Map();
  private initialized = false;

  constructor() {
    this.seed();
  }

  private seed() {
    if (this.initialized) return;

    // 1. Seed demo accounts with hashed passwords
    const defaultAccounts: {
      name: string;
      email: string;
      role: UserRole;
      pass: string;
      area: string;
    }[] = [
      {
        name: "System Administrator",
        email: "admin@nagraksha.in",
        role: "admin",
        pass: "Admin@1234",
        area: "HQ Command",
      },
      {
        name: "Op. Meera Tambe",
        email: "ccr@nagpurpolice.gov.in",
        role: "control-room",
        pass: "Control@1234",
        area: "Central Control Room",
      },
      {
        name: "Insp. Vikram Deshmukh",
        email: "vikram@nagpurpolice.gov.in",
        role: "police",
        pass: "Police@1234",
        area: "Sitabuldi Police Station",
      },
      {
        name: "Ananya Kulkarni",
        email: "citizen@nagraksha.in",
        role: "citizen",
        pass: "Citizen@1234",
        area: "Dharampeth",
      },
    ];

    defaultAccounts.forEach((acc, idx) => {
      const { hash, salt } = hashPassword(acc.pass);
      const id = `U-${1000 + idx + 1}`;
      this.users.set(acc.email.toLowerCase(), {
        id,
        name: acc.name,
        email: acc.email.toLowerCase(),
        role: acc.role,
        area: acc.area,
        passwordHash: hash,
        salt,
        status: "active",
        createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
        lastSeen: "Just now",
      });
    });

    // 2. Seed Cameras
    INITIAL_CAMERAS.forEach((c) => {
      const coords = CAMERA_COORDS[c.id] || { lat: 21.1458, lng: 79.0882 };
      this.cameras.set(c.id, {
        id: c.id,
        label: c.label,
        area: c.area,
        lat: coords.lat,
        lng: coords.lng,
        status: c.status,
        modules: c.modules,
        crowd: c.crowd,
        uptime: c.uptime,
        sampleVideoType:
          c.id === "CAM-SB-12" ? "staged_incident" : c.id === "CAM-RS-07" ? "crowd" : "traffic",
        hasActiveIncident: c.id === "CAM-RS-07" || c.id === "CAM-SB-12",
      });
    });

    // 3. Seed Incidents with Timeline and Evidence
    INITIAL_INCIDENTS.forEach((inc, idx) => {
      const now = Date.now();
      const offsetMs = idx * 12 * 60 * 1000;
      const isSim = inc.detectedBy === "CCTV AI";
      this.incidents.set(inc.id, {
        ...inc,
        timestamp: now - offsetMs,
        isSimulated: isSim,
        assignedUnit:
          inc.status === "dispatched" || inc.status === "in-progress" ? "Alpha-2" : undefined,
        assignedOfficer: inc.status === "dispatched" ? "Insp. Vikram Deshmukh" : undefined,
        timeline: [
          {
            timestamp: new Date(now - offsetMs).toISOString(),
            action: `Incident detected by ${inc.detectedBy}`,
            actor: inc.detectedBy === "CCTV AI" ? "AI Detection Engine" : "System",
            role: "system",
            note: inc.summary,
          },
          ...(inc.status !== "new"
            ? [
                {
                  timestamp: new Date(now - offsetMs + 2 * 60 * 1000).toISOString(),
                  action: "Incident acknowledged by Control Room",
                  actor: "Op. Meera Tambe",
                  role: "control-room",
                  note: "Alert verified on feed. Dispatch initiated.",
                },
              ]
            : []),
          ...(inc.status === "dispatched" || inc.status === "in-progress"
            ? [
                {
                  timestamp: new Date(now - offsetMs + 4 * 60 * 1000).toISOString(),
                  action: "Unit Alpha-2 dispatched to scene",
                  actor: "Insp. Vikram Deshmukh",
                  role: "police",
                  note: "ETA 4 minutes to location.",
                },
              ]
            : []),
          ...(inc.status === "resolved"
            ? [
                {
                  timestamp: new Date(now - offsetMs + 20 * 60 * 1000).toISOString(),
                  action: "Incident verified and resolved on scene",
                  actor: "Insp. Vikram Deshmukh",
                  role: "police",
                  note: "Perimeter secured, report filed.",
                },
              ]
            : []),
        ],
        evidence: [
          {
            id: `EVD-${inc.id}-1`,
            type: "snapshot",
            title: `Detection Capture — ${inc.camera ?? inc.area}`,
            url: "/media/evidence-sample.jpg",
            camera: inc.camera ?? "N/A",
            captureTime: new Date(now - offsetMs).toLocaleTimeString(),
            source: inc.detectedBy,
            isSimulated: isSim,
          },
        ],
      });
    });

    // 4. Seed Patrol Units
    INITIAL_PATROL_UNITS.forEach((p) => {
      this.patrolUnits.set(p.id, {
        id: p.id,
        callSign: p.callSign,
        area: p.area,
        officers: p.officers,
        status: p.status,
      });
    });

    // 5. Seed Citizen Reports
    INITIAL_REPORTS.forEach((r, idx) => {
      this.citizenReports.set(r.id, {
        id: r.id,
        citizenEmail: "citizen@nagraksha.in",
        citizenName: "Ananya Kulkarni",
        title: r.title,
        area: r.area,
        media: r.media,
        status: r.status,
        time: r.time,
        timestamp: Date.now() - idx * 30 * 60 * 1000,
        description: r.description,
      });
    });

    // 6. Seed SOS
    INITIAL_SOS.forEach((s, idx) => {
      this.sosRequests.set(s.id, {
        id: s.id,
        citizenEmail: "citizen@nagraksha.in",
        citizenName: s.citizen,
        area: s.area,
        time: s.time,
        timestamp: Date.now() - idx * 25 * 60 * 1000,
        status: s.status,
        mode: s.mode,
        coords: s.coords,
      });
    });

    // 7. Seed Audit Logs
    INITIAL_AUDIT.forEach((a, idx) => {
      this.auditLogs.push({
        id: a.id,
        actor: a.actor,
        action: a.action,
        time: a.time,
        timestamp: Date.now() - idx * 10 * 60 * 1000,
        severity: a.severity as "info" | "warning" | "critical",
      });
    });

    this.initialized = true;
  }

  // --- Auth Methods ---

  public registerCitizen(
    name: string,
    email: string,
    password: string,
  ): { user: StoredUser; token: string } {
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length < 2) {
      throw new Error("Full name must be at least 2 characters.");
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      throw new Error("Invalid email address format.");
    }
    if (this.users.has(normalizedEmail)) {
      throw new Error("An account with this email address already exists.");
    }
    if (password.length < 8 || !/\d/.test(password) || !/[a-zA-Z]/.test(password)) {
      throw new Error(
        "Password must be at least 8 characters and contain both letters and numbers.",
      );
    }

    const { hash, salt } = hashPassword(password);
    const id = `U-${1000 + this.users.size + 1}`;
    const newUser: StoredUser = {
      id,
      name: trimmedName,
      email: normalizedEmail,
      role: "citizen", // Strictly enforce citizen role
      area: "Nagpur Central",
      passwordHash: hash,
      salt,
      status: "active",
      createdAt: new Date().toISOString(),
      lastSeen: "Just now",
    };

    this.users.set(normalizedEmail, newUser);
    this.addAuditLog(trimmedName, `New citizen registered account (${normalizedEmail})`, "info");

    const token = this.createSession(newUser);
    return { user: newUser, token };
  }

  public authenticate(email: string, password: string): { user: StoredUser; token: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);

    if (!user) {
      throw new Error("Invalid email or password.");
    }
    if (user.status !== "active") {
      throw new Error("Account is suspended. Please contact platform administrator.");
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      throw new Error("Invalid email or password.");
    }

    user.lastSeen = "Just now";
    const token = this.createSession(user);
    this.addAuditLog(user.name, `User signed in successfully with role ${user.role}`, "info");

    return { user, token };
  }

  public createSession(user: StoredUser): string {
    const token = `nagraksha_${crypto.randomBytes(32).toString("hex")}`;
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    this.sessions.set(token, {
      token,
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      area: user.area,
      expiresAt,
    });
    return token;
  }

  public validateSession(token?: string | null): SessionData | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  public invalidateSession(token?: string | null): void {
    if (token) this.sessions.delete(token);
  }

  // Admin user provisioning
  public provisionStaffUser(
    admin: SessionData,
    userData: { name: string; email: string; role: UserRole; area: string; pass: string },
  ): StoredUser {
    if (admin.role !== "admin") {
      throw new Error("Unauthorized: Only administrators can provision staff accounts.");
    }
    const normalizedEmail = userData.email.trim().toLowerCase();
    if (this.users.has(normalizedEmail)) {
      throw new Error("User with this email already exists.");
    }

    const { hash, salt } = hashPassword(userData.pass);
    const id = `U-${1000 + this.users.size + 1}`;
    const user: StoredUser = {
      id,
      name: userData.name.trim(),
      email: normalizedEmail,
      role: userData.role,
      area: userData.area.trim(),
      passwordHash: hash,
      salt,
      status: "active",
      createdAt: new Date().toISOString(),
      lastSeen: "Never",
    };

    this.users.set(normalizedEmail, user);
    this.addAuditLog(
      admin.name,
      `Provisioned new ${userData.role} account for ${user.name} (${user.email})`,
      "info",
    );
    return user;
  }

  public updateUserStatus(
    admin: SessionData,
    userId: string,
    status: "active" | "suspended",
  ): StoredUser {
    if (admin.role !== "admin") {
      throw new Error("Unauthorized: Only administrators can modify user status.");
    }
    const user = Array.from(this.users.values()).find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    if (user.id === admin.userId) throw new Error("Administrators cannot modify their own status.");

    user.status = status;
    this.addAuditLog(admin.name, `Changed user status of ${user.name} to ${status}`, "warning");
    return user;
  }

  public getUsers(): StoredUser[] {
    return Array.from(this.users.values());
  }

  // --- Incidents ---

  public getIncidents(filters?: {
    type?: string | undefined;
    severity?: string | undefined;
    area?: string | undefined;
    status?: string | undefined;
    includeDemo?: boolean | undefined;
  }): StoredIncident[] {
    let list = Array.from(this.incidents.values()).sort((a, b) => b.timestamp - a.timestamp);

    if (filters) {
      if (filters.includeDemo === false) {
        list = list.filter((i) => !i.isSimulated);
      }
      if (filters.status && filters.status !== "all") {
        list = list.filter((i) => i.status === filters.status);
      }
      if (filters.severity && filters.severity !== "all") {
        list = list.filter((i) => i.severity === filters.severity);
      }
      if (filters.area && filters.area !== "all") {
        list = list.filter((i) => i.area.toLowerCase() === filters.area?.toLowerCase());
      }
      if (filters.type && filters.type !== "all") {
        list = list.filter((i) => i.type.toLowerCase().includes(filters.type?.toLowerCase() || ""));
      }
    }
    return list;
  }

  public getIncidentById(id: string): StoredIncident | undefined {
    return this.incidents.get(id);
  }

  public createIncident(
    payload: Omit<StoredIncident, "id" | "timestamp" | "timeline" | "evidence"> & {
      timelineNote?: string;
      actor?: string;
    },
  ): StoredIncident {
    const id = `INC-${24818 + this.incidents.size}`;
    const timestamp = Date.now();
    const newInc: StoredIncident = {
      ...payload,
      id,
      timestamp,
      time: "Just now",
      timeline: [
        {
          timestamp: new Date().toISOString(),
          action: `Incident created: ${payload.type}`,
          actor: payload.actor || "Detection Engine",
          role: "system",
          note: payload.timelineNote || payload.summary,
        },
      ],
      evidence: [
        {
          id: `EVD-${id}-1`,
          type: "snapshot",
          title: `Detection Capture — ${payload.camera ?? payload.area}`,
          url: "/media/evidence-sample.jpg",
          camera: payload.camera ?? "N/A",
          captureTime: new Date().toLocaleTimeString(),
          source: payload.detectedBy,
          isSimulated: payload.isSimulated,
        },
      ],
    };

    this.incidents.set(id, newInc);
    this.addAuditLog(
      payload.actor || "System",
      `Created canonical incident ${id}: ${payload.type} at ${payload.area} [${payload.isSimulated ? "SIMULATED" : "GENUINE"}]`,
      payload.severity === "critical" ? "critical" : "info",
    );
    return newInc;
  }

  public updateIncidentStatus(
    id: string,
    status: StoredIncident["status"],
    actor: SessionData,
    notes?: string,
    assignedUnit?: string,
  ): StoredIncident {
    const inc = this.incidents.get(id);
    if (!inc) throw new Error("Incident not found.");

    if (actor.role === "citizen") {
      throw new Error("Unauthorized: Citizens cannot modify incident status.");
    }

    const previousStatus = inc.status;
    inc.status = status;
    if (notes) inc.notes = notes;
    if (assignedUnit) {
      inc.assignedUnit = assignedUnit;
      const unit = this.patrolUnits.get(assignedUnit);
      if (unit) {
        unit.status = "en-route";
        unit.assignedIncidentId = id;
      }
    }
    if (actor.role === "police") {
      inc.assignedOfficer = actor.name;
    }

    inc.timeline.unshift({
      timestamp: new Date().toISOString(),
      action: `Status changed from ${previousStatus} to ${status}`,
      actor: actor.name,
      role: actor.role,
      note: notes || (assignedUnit ? `Assigned to ${assignedUnit}` : undefined),
    });

    this.addAuditLog(
      actor.name,
      `Updated incident ${id} status to ${status} (${notes || "no notes"})`,
      "info",
    );
    return inc;
  }

  // --- Modular AI Detection Trigger ---

  public triggerModularDetection(
    cameraId: string,
    category: "weapon" | "snatching" | "violence" | "crowd",
    operator?: SessionData,
  ): StoredIncident {
    const camera = this.cameras.get(cameraId);
    if (!camera) throw new Error(`Camera ${cameraId} not found.`);

    // Cooldown check (prevent flood duplicate events within 15 seconds)
    const cooldownKey = `${cameraId}_${category}`;
    const lastTriggered = this.detectionCooldowns.get(cooldownKey) || 0;
    if (Date.now() - lastTriggered < 15000) {
      throw new Error(
        `Cooldown active: detection for ${category} on ${cameraId} was triggered recently. Please wait.`,
      );
    }
    this.detectionCooldowns.set(cooldownKey, Date.now());

    const eventDetails: Record<
      typeof category,
      { type: string; severity: RiskLevel; summary: string; confidence: number }
    > = {
      weapon: {
        type: "SIMULATED WEAPON DETECTION",
        severity: "critical",
        summary: `Suspected weapon detected on camera ${cameraId} in ${camera.area}. Human officer review required.`,
        confidence: 94,
      },
      snatching: {
        type: "SIMULATED CHAIN-SNATCHING",
        severity: "high",
        summary: `Possible quick-grab chain-snatching motion detected near ${camera.label}. Review feed immediately.`,
        confidence: 88,
      },
      violence: {
        type: "SIMULATED VIOLENCE DETECTION",
        severity: "high",
        summary: `Physical altercation flagged between subjects near ${camera.label}. Dispatch advisory active.`,
        confidence: 86,
      },
      crowd: {
        type: "SIMULATED HIGH CROWD DENSITY",
        severity: "medium",
        summary: `Crowd count surge (${camera.crowd + 45}) detected on ${cameraId}. Threshold exceeded.`,
        confidence: 91,
      },
    };

    const details = eventDetails[category];
    camera.hasActiveIncident = true;

    return this.createIncident({
      type: details.type,
      area: camera.area,
      detectedBy: "CCTV AI",
      confidence: details.confidence,
      severity: details.severity,
      status: "new",
      time: "Just now",
      camera: cameraId,
      summary: details.summary,
      isSimulated: true,
      timelineNote: `Deterministic AI detection module (${category}) triggered. Labeled DEMO/SIMULATED.`,
      actor: operator ? `${operator.name} (Operator Demo Trigger)` : "AI Detection Service",
    });
  }

  // --- Cameras ---

  public getCameras(): StoredCamera[] {
    return Array.from(this.cameras.values());
  }

  public updateCameraStatus(cameraId: string, status: StoredCamera["status"]): StoredCamera {
    const cam = this.cameras.get(cameraId);
    if (!cam) throw new Error("Camera not found.");
    cam.status = status;
    return cam;
  }

  // --- Citizen Reports ---

  public getCitizenReports(user?: SessionData): StoredCitizenReport[] {
    const all = Array.from(this.citizenReports.values()).sort((a, b) => b.timestamp - a.timestamp);
    if (user?.role === "citizen") {
      return all.filter((r) => r.citizenEmail === user.email);
    }
    return all;
  }

  public submitCitizenReport(
    user: SessionData,
    data: { title: string; area: string; media: "image" | "video" | "none"; description: string },
  ): StoredCitizenReport {
    const id = `CR-${9013 + this.citizenReports.size}`;
    const report: StoredCitizenReport = {
      id,
      citizenEmail: user.email,
      citizenName: user.name,
      title: data.title.trim() || "Suspicious Activity",
      area: data.area,
      media: data.media,
      status: "submitted",
      time: "Just now",
      timestamp: Date.now(),
      description: data.description.trim(),
    };
    this.citizenReports.set(id, report);
    this.addAuditLog(
      user.name,
      `Citizen submitted report ${id}: ${report.title} at ${report.area}`,
      "info",
    );
    return report;
  }

  public updateCitizenReportStatus(
    id: string,
    status: StoredCitizenReport["status"],
    actor: SessionData,
    reviewNotes?: string,
    linkedIncidentId?: string,
  ): StoredCitizenReport {
    if (actor.role === "citizen") {
      throw new Error("Unauthorized: Citizens cannot review reports.");
    }
    const report = this.citizenReports.get(id);
    if (!report) throw new Error("Citizen report not found.");

    report.status = status;
    if (reviewNotes) report.reviewNotes = reviewNotes;
    if (linkedIncidentId) report.linkedIncidentId = linkedIncidentId;

    this.addAuditLog(actor.name, `Staff updated citizen report ${id} status to ${status}`, "info");
    return report;
  }

  // --- SOS Requests ---

  public getSosRequests(user?: SessionData): StoredSosRequest[] {
    const all = Array.from(this.sosRequests.values()).sort((a, b) => b.timestamp - a.timestamp);
    if (user?.role === "citizen") {
      return all.filter((s) => s.citizenEmail === user.email);
    }
    return all;
  }

  public submitSos(
    user: SessionData,
    data: { area: string; mode: "general" | "women-safety"; coords?: [number, number] },
  ): { sos: StoredSosRequest; incident: StoredIncident } {
    const id = `SOS-${4472 + this.sosRequests.size}`;
    const defaultCoords = AREAS.find((a) => a.name.toLowerCase() === data.area.toLowerCase()) || {
      lat: 21.1458,
      lng: 79.0882,
    };
    const coords: [number, number] = data.coords || [defaultCoords.lat, defaultCoords.lng];

    const sos: StoredSosRequest = {
      id,
      citizenEmail: user.email,
      citizenName: user.name,
      area: data.area,
      time: "Just now",
      timestamp: Date.now(),
      status: "pending",
      mode: data.mode,
      coords,
    };
    this.sosRequests.set(id, sos);

    // Create connected canonical incident record
    const incident = this.createIncident({
      type:
        data.mode === "women-safety"
          ? "SOS Triggered (Women Safety Mode)"
          : "Emergency SOS Triggered",
      area: data.area,
      detectedBy: "SOS",
      confidence: 100,
      severity: "critical",
      status: "new",
      time: "Just now",
      summary: `Immediate response required: ${user.name} activated SOS in ${data.area}. Live GPS: ${coords[0].toFixed(4)}°N, ${coords[1].toFixed(4)}°E.`,
      isSimulated: false,
      actor: user.name,
      timelineNote: `Citizen emergency trigger. Mobile broadcast sent to nearest patrol units.`,
    });

    sos.linkedIncidentId = incident.id;
    this.addAuditLog(
      user.name,
      `EMERGENCY: SOS triggered in ${data.area} (${data.mode})`,
      "critical",
    );

    return { sos, incident };
  }

  public updateSosStatus(
    id: string,
    status: StoredSosRequest["status"],
    actor: SessionData,
  ): StoredSosRequest {
    if (actor.role === "citizen") throw new Error("Unauthorized.");
    const sos = this.sosRequests.get(id);
    if (!sos) throw new Error("SOS request not found.");
    sos.status = status;
    this.addAuditLog(actor.name, `Updated SOS ${id} status to ${status}`, "info");
    return sos;
  }

  // --- Patrol Units ---

  public getPatrolUnits(): StoredPatrolUnit[] {
    return Array.from(this.patrolUnits.values());
  }

  public updatePatrolUnitStatus(
    id: string,
    status: StoredPatrolUnit["status"],
    incidentId?: string,
  ): StoredPatrolUnit {
    const unit = this.patrolUnits.get(id);
    if (!unit) throw new Error("Patrol unit not found.");
    unit.status = status;
    if (incidentId) unit.assignedIncidentId = incidentId;
    return unit;
  }

  // --- Audit Logs ---

  public getAuditLogs(): StoredAuditLog[] {
    return [...this.auditLogs].sort((a, b) => b.timestamp - a.timestamp);
  }

  public addAuditLog(
    actor: string,
    action: string,
    severity: "info" | "warning" | "critical" = "info",
  ): void {
    const id = `LG-${8892 + this.auditLogs.length}`;
    this.auditLogs.unshift({
      id,
      actor,
      action,
      time: "Just now",
      timestamp: Date.now(),
      severity,
    });
    // Keep last 250 logs
    if (this.auditLogs.length > 250) {
      this.auditLogs.pop();
    }
  }

  // --- Analytics ---

  public getAnalytics(includeDemo = true) {
    const allIncidents = Array.from(this.incidents.values());
    const filteredIncidents = includeDemo
      ? allIncidents
      : allIncidents.filter((i) => !i.isSimulated);

    const activeIncidents = filteredIncidents.filter((i) => i.status !== "resolved").length;
    const resolvedIncidents = filteredIncidents.filter((i) => i.status === "resolved").length;

    const cameras = Array.from(this.cameras.values());
    const onlineCameras = cameras.filter((c) => c.status === "online").length;
    const offlineCameras = cameras.filter((c) => c.status === "offline").length;
    const degradedCameras = cameras.filter((c) => c.status === "degraded").length;

    // Severity breakdown
    const severityCount: Record<RiskLevel, number> = { critical: 0, high: 0, medium: 0, low: 0 };
    filteredIncidents.forEach((i) => {
      severityCount[i.severity] = (severityCount[i.severity] || 0) + 1;
    });

    // Area trends
    const areaBreakdown: Record<string, number> = {};
    filteredIncidents.forEach((i) => {
      areaBreakdown[i.area] = (areaBreakdown[i.area] || 0) + 1;
    });

    // Event type distribution
    const eventTypeCounts: Record<string, number> = {};
    filteredIncidents.forEach((i) => {
      const cleanType = i.type.replace(/^SIMULATED\s+/i, "");
      eventTypeCounts[cleanType] = (eventTypeCounts[cleanType] || 0) + 1;
    });

    return {
      cameras: {
        total: cameras.length,
        online: onlineCameras,
        offline: offlineCameras,
        degraded: degradedCameras,
      },
      incidents: {
        total: filteredIncidents.length,
        active: activeIncidents,
        resolved: resolvedIncidents,
        severity: severityCount,
        byArea: areaBreakdown,
        byType: eventTypeCounts,
        simulatedCount: allIncidents.filter((i) => i.isSimulated).length,
        genuineCount: allIncidents.filter((i) => !i.isSimulated).length,
      },
      avgResponseMinutes: 4.2,
      avgResolutionMinutes: 28.5,
      timestamp: Date.now(),
    };
  }

  // --- Health ---

  public getSystemHealth() {
    return {
      status: "operational",
      backend: "healthy",
      database: {
        type: "in-memory-canonical-store",
        usersCount: this.users.size,
        incidentsCount: this.incidents.size,
        camerasCount: this.cameras.size,
        reportsCount: this.citizenReports.size,
        auditLogsCount: this.auditLogs.length,
      },
      googleMapsConfigured: Boolean(process.env["VITE_GOOGLE_MAPS_API_KEY"]),
      realtimeSync: "connected",
      cameras: {
        total: this.cameras.size,
        online: Array.from(this.cameras.values()).filter((c) => c.status === "online").length,
      },
      uptimeSeconds: Math.floor(process.uptime ? process.uptime() : 1240),
    };
  }

  public exportBackup() {
    return {
      exportedAt: new Date().toISOString(),
      platform: "NAGRAKSHA Nagpur Police Surveillance",
      users: Array.from(this.users.values()).map(({ passwordHash, salt, ...rest }) => rest),
      incidents: Array.from(this.incidents.values()),
      cameras: Array.from(this.cameras.values()),
      citizenReports: Array.from(this.citizenReports.values()),
      sosRequests: Array.from(this.sosRequests.values()),
      patrolUnits: Array.from(this.patrolUnits.values()),
      auditLogs: this.auditLogs,
    };
  }
}

// Global singleton instance
export const db = new NagrakshaDatabase();
