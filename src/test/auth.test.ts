import { describe, it, expect } from "vitest";
import { db, hashPassword, verifyPassword } from "../server/db";
import { ROLE_META, canAccessRole } from "../lib/nagraksha/session";

describe("PHASE 1: Authentication, Registration & RBAC", () => {
  it("authenticates existing pre-seeded admin account", () => {
    const res = db.authenticate("admin@nagraksha.in", "Admin@1234");
    expect(res.user.role).toBe("admin");
    expect(res.user.name).toBe("System Administrator");
    expect(res.token).toBeDefined();
  });

  it("authenticates existing pre-seeded police officer account", () => {
    const res = db.authenticate("vikram@nagpurpolice.gov.in", "Police@1234");
    expect(res.user.role).toBe("police");
    expect(res.user.name).toBe("Insp. Vikram Deshmukh");
  });

  it("authenticates existing pre-seeded control room operator account", () => {
    const res = db.authenticate("ccr@nagpurpolice.gov.in", "Control@1234");
    expect(res.user.role).toBe("control-room");
    expect(res.user.name).toBe("Op. Meera Tambe");
  });

  it("successfully registers a new citizen (e.g. Sejal Kashyap) and returns correct display name", () => {
    const uniqueEmail = `sejal_${Date.now()}@example.com`;
    const res = db.registerCitizen("Sejal Kashyap", uniqueEmail, "SejalPass123");

    expect(res.user.name).toBe("Sejal Kashyap");
    expect(res.user.email).toBe(uniqueEmail);
    expect(res.user.role).toBe("citizen"); // Strictly citizen role
    expect(res.token).toBeDefined();

    // Authenticate with new account
    const loginRes = db.authenticate(uniqueEmail, "SejalPass123");
    expect(loginRes.user.name).toBe("Sejal Kashyap");
  });

  it("rejects registration with invalid email format", () => {
    expect(() => {
      db.registerCitizen("John Doe", "invalid-email-format", "ValidPass123");
    }).toThrow(/Invalid email address/i);
  });

  it("rejects registration with duplicate email", () => {
    expect(() => {
      db.registerCitizen("Duplicate User", "admin@nagraksha.in", "ValidPass123");
    }).toThrow(/already exists/i);
  });

  it("rejects registration with weak password (missing numbers or too short)", () => {
    expect(() => {
      db.registerCitizen("Test User", "testpass@example.com", "short");
    }).toThrow(/at least 8 characters/i);

    expect(() => {
      db.registerCitizen("Test User", "testpass2@example.com", "lettersonlyhere");
    }).toThrow(/contain both letters and numbers/i);
  });

  it("validates session token and handles invalid/expired token", () => {
    const loginRes = db.authenticate("admin@nagraksha.in", "Admin@1234");
    const session = db.validateSession(loginRes.token);
    expect(session).not.toBeNull();
    expect(session?.name).toBe("System Administrator");

    // Invalid token
    expect(db.validateSession("invalid_token_12345")).toBeNull();

    // Invalidation (logout)
    db.invalidateSession(loginRes.token);
    expect(db.validateSession(loginRes.token)).toBeNull();
  });

  it("prevents privilege escalation: public registration never allows privileged roles", () => {
    const email = `public_user_${Date.now()}@test.com`;
    const res = db.registerCitizen("Public User", email, "Password123");
    expect(res.user.role).toBe("citizen");
  });

  it("allows administrator to provision privileged staff accounts", () => {
    const adminSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "admin")!),
    )!;
    const newOfficer = db.provisionStaffUser(adminSession, {
      name: "Inspector Vinay",
      email: `inspector_vinay_${Date.now()}@nagpurpolice.gov.in`,
      role: "police",
      area: "Sitabuldi Police Station",
      pass: "Inspector@123",
    });

    expect(newOfficer.name).toBe("Inspector Vinay");
    expect(newOfficer.role).toBe("police");

    // Attempting to provision from a citizen session must throw
    const citizenSession = db.validateSession(
      db.createSession(db.getUsers().find((u) => u.role === "citizen")!),
    )!;
    expect(() => {
      db.provisionStaffUser(citizenSession, {
        name: "Unauthorized Staff",
        email: "unauth@test.com",
        role: "police",
        area: "Nagpur",
        pass: "Pass1234",
      });
    }).toThrow(/Unauthorized/i);
  });

  it("verifies role home route mapping", () => {
    expect(ROLE_META.citizen.home).toBe("/citizen");
    expect(ROLE_META.police.home).toBe("/police");
    expect(ROLE_META["control-room"].home).toBe("/control-room");
    expect(ROLE_META.admin.home).toBe("/admin");
  });

  it("enforces permission access matrix", () => {
    expect(canAccessRole("citizen", "citizen")).toBe(true);
    expect(canAccessRole("citizen", "police")).toBe(false);
    expect(canAccessRole("citizen", "admin")).toBe(false);
    expect(canAccessRole("police", "police")).toBe(true);
    expect(canAccessRole("police", "admin")).toBe(false);
    expect(canAccessRole("admin", "police")).toBe(true);
    expect(canAccessRole("admin", "citizen")).toBe(true);
  });
});
