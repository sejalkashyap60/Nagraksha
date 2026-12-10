/**
 * NAGRAKSHA Central Server API Router
 * Enforces role-based permissions, handles data validation, and routes requests to the canonical database.
 */

import { db, type SessionData, type IncidentStatus, type StoredIncident } from "./db";
import type { RiskLevel, UserRole } from "../lib/nagraksha/types";

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-session-token",
      ...headers,
    },
  });
}

function errorJson(message: string, status = 400): Response {
  return json({ error: message, success: false }, status);
}

function getSession(req: Request): SessionData | null {
  const authHeader = req.headers.get("Authorization") || req.headers.get("authorization");
  let token: string | null = null;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else {
    token = req.headers.get("x-session-token");
  }
  return db.validateSession(token);
}

export async function handleApiRequest(req: Request): Promise<Response | null> {
  const url = new URL(req.url);
  const pathname = url.pathname;
  const method = req.method.toUpperCase();

  // Handle CORS preflight
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-session-token",
      },
    });
  }

  // Only handle /api/ routes
  if (!pathname.startsWith("/api/")) {
    return null;
  }

  try {
    // 1. Auth routes
    if (pathname === "/api/auth/register" && method === "POST") {
      const body = (await req.json()) as {
        name?: string;
        email?: string;
        password?: string;
        confirmPassword?: string;
      };
      if (!body.name || !body.email || !body.password) {
        return errorJson("Name, email and password are required.");
      }
      if (body.confirmPassword && body.password !== body.confirmPassword) {
        return errorJson("Password confirmation does not match.");
      }
      const { user, token } = db.registerCitizen(body.name, body.email, body.password);
      return json({
        success: true,
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, area: user.area },
      });
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      const body = (await req.json()) as { email?: string; password?: string };
      if (!body.email || !body.password) {
        return errorJson("Email and password are required.");
      }
      const { user, token } = db.authenticate(body.email, body.password);
      return json({
        success: true,
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, area: user.area },
      });
    }

    if (pathname === "/api/auth/me" && method === "GET") {
      const session = getSession(req);
      if (!session) {
        return errorJson("Unauthorized: Valid session required.", 401);
      }
      return json({ success: true, user: session });
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      const authHeader = req.headers.get("Authorization") || req.headers.get("authorization");
      const token = authHeader?.replace(/^Bearer\s+/, "") || req.headers.get("x-session-token");
      db.invalidateSession(token);
      return json({ success: true, message: "Logged out successfully." });
    }

    // 2. Incident routes
    if (pathname === "/api/incidents" && method === "GET") {
      const type = url.searchParams.get("type") || undefined;
      const severity = url.searchParams.get("severity") || undefined;
      const area = url.searchParams.get("area") || undefined;
      const status = url.searchParams.get("status") || undefined;
      const includeDemo = url.searchParams.get("includeDemo") !== "false";

      const incidents = db.getIncidents({ type, severity, area, status, includeDemo });
      return json({ success: true, incidents });
    }

    if (pathname.match(/^\/api\/incidents\/[a-zA-Z0-9_-]+$/) && method === "GET") {
      const id = pathname.split("/")[3];
      if (!id) return errorJson("Missing incident ID", 400);
      const inc = db.getIncidentById(id);
      if (!inc) return errorJson("Incident not found", 404);
      return json({ success: true, incident: inc });
    }

    if (pathname.match(/^\/api\/incidents\/[a-zA-Z0-9_-]+\/status$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session) return errorJson("Unauthorized: Must be logged in.", 401);
      const id = pathname.split("/")[3];
      if (!id) return errorJson("Missing incident ID", 400);
      const body = (await req.json()) as {
        status: IncidentStatus;
        notes?: string;
        assignedUnit?: string;
      };
      const updated = db.updateIncidentStatus(
        id,
        body.status,
        session,
        body.notes,
        body.assignedUnit,
      );
      return json({ success: true, incident: updated });
    }

    if (pathname === "/api/incidents" && method === "POST") {
      const session = getSession(req);
      if (!session) return errorJson("Unauthorized.", 401);
      const body = (await req.json()) as Omit<
        StoredIncident,
        "id" | "timestamp" | "timeline" | "evidence"
      >;
      const inc = db.createIncident({
        ...body,
        actor: session.name,
      });
      return json({ success: true, incident: inc });
    }

    // 3. Modular AI Detection
    if (pathname === "/api/detection/simulate" && method === "POST") {
      const session = getSession(req);
      const body = (await req.json()) as {
        cameraId?: string;
        category?: "weapon" | "snatching" | "violence" | "crowd";
      };
      const cameraId = body.cameraId || "CAM-RS-07";
      const category = body.category || "weapon";

      const incident = db.triggerModularDetection(cameraId, category, session || undefined);
      return json({
        success: true,
        incident,
        message: `Simulated detection generated for ${category} on ${cameraId}. Flagged DEMO/SIMULATED.`,
      });
    }

    // 4. Cameras
    if (pathname === "/api/cameras" && method === "GET") {
      const cameras = db.getCameras();
      return json({ success: true, cameras });
    }

    if (pathname.match(/^\/api\/cameras\/[a-zA-Z0-9_-]+\/status$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session || (session.role !== "admin" && session.role !== "control-room")) {
        return errorJson("Forbidden: Insufficient permissions.", 403);
      }
      const id = pathname.split("/")[3];
      if (!id) return errorJson("Missing camera ID", 400);
      const body = (await req.json()) as { status: "online" | "offline" | "degraded" };
      const updated = db.updateCameraStatus(id, body.status);
      return json({ success: true, camera: updated });
    }

    // 5. Citizen Reports
    if (pathname === "/api/citizen/reports" && method === "GET") {
      const session = getSession(req);
      const reports = db.getCitizenReports(session || undefined);
      return json({ success: true, reports });
    }

    if (pathname === "/api/citizen/reports" && method === "POST") {
      const session = getSession(req);
      if (!session) return errorJson("Unauthorized: Please sign in to submit a report.", 401);
      const body = (await req.json()) as {
        title: string;
        area: string;
        media: "image" | "video" | "none";
        description: string;
      };
      if (!body.title || !body.description || !body.area) {
        return errorJson("Title, area and description are required.");
      }
      const report = db.submitCitizenReport(session, body);
      return json({ success: true, report });
    }

    if (pathname.match(/^\/api\/citizen\/reports\/[a-zA-Z0-9_-]+$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session || session.role === "citizen") {
        return errorJson("Forbidden: Only police and operators can review citizen reports.", 403);
      }
      const id = pathname.split("/")[4];
      if (!id) return errorJson("Missing report ID", 400);
      const body = (await req.json()) as {
        status: "submitted" | "verified" | "resolved";
        reviewNotes?: string;
        linkedIncidentId?: string;
      };
      const updated = db.updateCitizenReportStatus(
        id,
        body.status,
        session,
        body.reviewNotes,
        body.linkedIncidentId,
      );
      return json({ success: true, report: updated });
    }

    // 6. SOS
    if (pathname === "/api/citizen/sos" && method === "GET") {
      const session = getSession(req);
      const sos = db.getSosRequests(session || undefined);
      return json({ success: true, sos });
    }

    if (pathname === "/api/citizen/sos" && method === "POST") {
      const session = getSession(req);
      if (!session) return errorJson("Unauthorized.", 401);
      const body = (await req.json()) as {
        area: string;
        mode: "general" | "women-safety";
        coords?: [number, number];
      };
      const res = db.submitSos(session, body);
      return json({ success: true, sos: res.sos, incident: res.incident });
    }

    if (pathname.match(/^\/api\/citizen\/sos\/[a-zA-Z0-9_-]+$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session || session.role === "citizen") return errorJson("Forbidden.", 403);
      const id = pathname.split("/")[4];
      if (!id) return errorJson("Missing SOS ID", 400);
      const body = (await req.json()) as { status: "pending" | "acknowledged" | "resolved" };
      const updated = db.updateSosStatus(id, body.status, session);
      return json({ success: true, sos: updated });
    }

    // 7. Patrol Units
    if (pathname === "/api/patrol/units" && method === "GET") {
      return json({ success: true, units: db.getPatrolUnits() });
    }

    if (pathname.match(/^\/api\/patrol\/units\/[a-zA-Z0-9_-]+$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session || session.role === "citizen") return errorJson("Forbidden.", 403);
      const id = pathname.split("/")[4];
      if (!id) return errorJson("Missing unit ID", 400);
      const body = (await req.json()) as {
        status: "available" | "en-route" | "on-scene";
        incidentId?: string;
      };
      const unit = db.updatePatrolUnitStatus(id, body.status, body.incidentId);
      return json({ success: true, unit });
    }

    // 8. Admin Routes
    if (pathname === "/api/admin/users" && method === "GET") {
      const session = getSession(req);
      if (!session || session.role !== "admin")
        return errorJson("Forbidden: Administrator only.", 403);
      const users = db.getUsers().map(({ passwordHash, salt, ...rest }) => rest);
      return json({ success: true, users });
    }

    if (pathname === "/api/admin/users" && method === "POST") {
      const session = getSession(req);
      if (!session || session.role !== "admin")
        return errorJson("Forbidden: Administrator only.", 403);
      const body = (await req.json()) as {
        name: string;
        email: string;
        role: UserRole;
        area: string;
        pass: string;
      };
      if (!body.name || !body.email || !body.role || !body.pass) {
        return errorJson("Name, email, role and password are required.");
      }
      const newUser = db.provisionStaffUser(session, body);
      const { passwordHash, salt, ...safeUser } = newUser;
      return json({ success: true, user: safeUser });
    }

    if (pathname.match(/^\/api\/admin\/users\/[a-zA-Z0-9_-]+$/) && method === "PATCH") {
      const session = getSession(req);
      if (!session || session.role !== "admin")
        return errorJson("Forbidden: Administrator only.", 403);
      const id = pathname.split("/")[4];
      if (!id) return errorJson("Missing user ID", 400);
      const body = (await req.json()) as { status: "active" | "suspended" };
      const updated = db.updateUserStatus(session, id, body.status);
      const { passwordHash, salt, ...safeUser } = updated;
      return json({ success: true, user: safeUser });
    }

    if (pathname === "/api/admin/logs" && method === "GET") {
      const session = getSession(req);
      if (!session || (session.role !== "admin" && session.role !== "control-room")) {
        return errorJson("Forbidden: Privileged access required.", 403);
      }
      return json({ success: true, logs: db.getAuditLogs() });
    }

    if (pathname === "/api/admin/health" && method === "GET") {
      return json({ success: true, health: db.getSystemHealth() });
    }

    if (pathname === "/api/admin/export" && method === "GET") {
      const session = getSession(req);
      if (!session || session.role !== "admin")
        return errorJson("Forbidden: Administrator only.", 403);
      return json({ success: true, backup: db.exportBackup() });
    }

    // 9. Analytics
    if (pathname === "/api/analytics" && method === "GET") {
      const includeDemo = url.searchParams.get("includeDemo") !== "false";
      return json({ success: true, analytics: db.getAnalytics(includeDemo) });
    }

    return errorJson("Not found", 404);
  } catch (err: unknown) {
    console.error("API Error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return errorJson(message, 500);
  }
}
