import { describe, it, expect } from "vitest";
import { db } from "../server/db";

describe("PHASE 5 & 6 & 7: Canonical Incident Service, Triage & Patrol Dispatch", () => {
  it("creates exactly one canonical incident record that is accessible across all roles", () => {
    const inc = db.createIncident({
      type: "SIMULATED WEAPON DETECTION",
      area: "Railway Station",
      detectedBy: "CCTV AI",
      confidence: 93,
      severity: "critical",
      status: "new",
      time: "Just now",
      camera: "CAM-RS-07",
      summary: "Bladed weapon detected in crowd lane near platform 1 exit.",
      isSimulated: true,
    });

    expect(inc.id).toMatch(/^INC-\d+/);
    expect(inc.isSimulated).toBe(true);

    // Verify record retrieval by ID
    const retrieved = db.getIncidentById(inc.id);
    expect(retrieved).toBeDefined();
    expect(retrieved?.id).toBe(inc.id);
    expect(retrieved?.type).toBe(inc.type);
    expect(retrieved?.timeline.length).toBeGreaterThan(0);
    expect(retrieved?.evidence.length).toBeGreaterThan(0);
  });

  it("progresses incident through lifecycle: new -> acknowledged -> assigned -> in-progress -> resolved", () => {
    const inc = db.createIncident({
      type: "SIMULATED VIOLENCE DETECTION",
      area: "Sitabuldi",
      detectedBy: "CCTV AI",
      confidence: 89,
      severity: "high",
      status: "new",
      time: "Just now",
      camera: "CAM-SB-12",
      summary: "Physical altercation detected outside market.",
      isSimulated: true,
    });

    const policeSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "police")!),
    )!;

    // 1. Acknowledge
    const ackInc = db.updateIncidentStatus(
      inc.id,
      "acknowledged",
      policeSession,
      "Alert acknowledged by officer.",
    );
    expect(ackInc.status).toBe("acknowledged");
    expect(ackInc.timeline[0]?.action).toContain("acknowledged");

    // 2. Assign Unit
    const assignInc = db.updateIncidentStatus(
      inc.id,
      "assigned",
      policeSession,
      "Dispatched unit Alpha-1 to location",
      "PU-01",
    );
    expect(assignInc.status).toBe("assigned");
    expect(assignInc.assignedUnit).toBe("PU-01");

    // Verify patrol unit status is set to en-route
    const unit = db.getPatrolUnits().find((u) => u.id === "PU-01");
    expect(unit?.status).toBe("en-route");

    // 3. In-Progress
    const progInc = db.updateIncidentStatus(
      inc.id,
      "in-progress",
      policeSession,
      "Unit on scene, investigating.",
    );
    expect(progInc.status).toBe("in-progress");

    // 4. Resolve
    const resInc = db.updateIncidentStatus(
      inc.id,
      "resolved",
      policeSession,
      "Subjects dispersed, scene secured.",
    );
    expect(resInc.status).toBe("resolved");
  });

  it("prevents citizens from modifying incident status", () => {
    const inc = db.createIncident({
      type: "Test Event",
      area: "Sadar",
      detectedBy: "Citizen Report",
      confidence: 70,
      severity: "medium",
      status: "new",
      time: "Just now",
      summary: "Test summary",
      isSimulated: false,
    });

    const citizenSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "citizen")!),
    )!;

    expect(() => {
      db.updateIncidentStatus(inc.id, "resolved", citizenSession, "Unauthorized attempt");
    }).toThrow(/Unauthorized/i);
  });

  it("attaches evidence metadata with non-fabrication guarantee", () => {
    const inc = db.createIncident({
      type: "SIMULATED CHAIN-SNATCHING",
      area: "Sitabuldi",
      detectedBy: "CCTV AI",
      confidence: 88,
      severity: "high",
      status: "new",
      time: "Just now",
      camera: "CAM-SB-12",
      summary: "Snatching motion flagged.",
      isSimulated: true,
    });

    expect(inc.evidence).toBeDefined();
    expect(inc.evidence?.[0]?.camera).toBe("CAM-SB-12");
    expect(inc.evidence?.[0]?.isSimulated).toBe(true);
    expect(inc.evidence?.[0]?.source).toBe("CCTV AI");
  });
});
