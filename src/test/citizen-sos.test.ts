import { describe, it, expect } from "vitest";
import { db } from "../server/db";

describe("PHASE 8: Citizen Complaints, Reports & SOS Integration", () => {
  it("submits a citizen report and generates official tracking ID CR-XXXX", () => {
    const citizenSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "citizen")!),
    )!;

    const report = db.submitCitizenReport(citizenSession, {
      title: "Broken streetlight causing blind spot",
      area: "Ambazari",
      media: "image",
      description: "Streetlights not functioning on promenade path after 8 PM.",
    });

    expect(report.id).toMatch(/^CR-\d+/);
    expect(report.status).toBe("submitted");
    expect(report.citizenEmail).toBe(citizenSession.email);
    expect(report.citizenName).toBe(citizenSession.name);
  });

  it("restricts citizen visibility: citizens can only see their own reports", () => {
    // Register separate citizen
    const userA = db.registerCitizen(
      "Citizen Alpha",
      `alpha_${Date.now()}@test.com`,
      "AlphaPass123",
    );
    const sessionA = db.validateSession(userA.token)!;

    const userB = db.registerCitizen("Citizen Beta", `beta_${Date.now()}@test.com`, "BetaPass123");
    const sessionB = db.validateSession(userB.token)!;

    db.submitCitizenReport(sessionA, {
      title: "Alpha Secret Report",
      area: "Sitabuldi",
      media: "none",
      description: "Alpha confidential text",
    });

    const reportsA = db.getCitizenReports(sessionA);
    const reportsB = db.getCitizenReports(sessionB);

    expect(reportsA.some((r) => r.title === "Alpha Secret Report")).toBe(true);
    expect(reportsB.some((r) => r.title === "Alpha Secret Report")).toBe(false);
  });

  it("allows staff to review, verify or link report to an incident", () => {
    const citizenSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "citizen")!),
    )!;
    const report = db.submitCitizenReport(citizenSession, {
      title: "Fight outside market",
      area: "Sitabuldi",
      media: "video",
      description: "Multiple individuals shouting and pushing.",
    });

    const policeSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "police")!),
    )!;

    const reviewed = db.updateCitizenReportStatus(
      report.id,
      "verified",
      policeSession,
      "Officer dispatched. Linked to market surveillance CAM-SB-12.",
      "INC-24816",
    );

    expect(reviewed.status).toBe("verified");
    expect(reviewed.reviewNotes).toContain("Officer dispatched");
    expect(reviewed.linkedIncidentId).toBe("INC-24816");
  });

  it("triggers emergency SOS, generates tracking ID and canonical emergency incident", () => {
    const citizenSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "citizen")!),
    )!;

    const { sos, incident } = db.submitSos(citizenSession, {
      area: "Futala Lake",
      mode: "women-safety",
      coords: [21.1483, 79.0374],
    });

    expect(sos.id).toMatch(/^SOS-\d+/);
    expect(sos.mode).toBe("women-safety");
    expect(sos.status).toBe("pending");
    expect(sos.coords[0]).toBeCloseTo(21.1483);
    expect(sos.coords[1]).toBeCloseTo(79.0374);

    expect(incident).toBeDefined();
    expect(incident.id).toMatch(/^INC-\d+/);
    expect(incident.severity).toBe("critical");
    expect(incident.detectedBy).toBe("SOS");
    expect(sos.linkedIncidentId).toBe(incident.id);
  });
});
