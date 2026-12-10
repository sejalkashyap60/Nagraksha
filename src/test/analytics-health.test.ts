import { describe, it, expect } from "vitest";
import { db } from "../server/db";

describe("PHASE 9 & 10: Live Analytics & System Health Telemetry", () => {
  it("aggregates real operational metrics from canonical database", () => {
    const stats = db.getAnalytics(true);
    expect(stats.cameras.total).toBe(8);
    expect(stats.cameras.online).toBeGreaterThanOrEqual(1);
    expect(stats.incidents.total).toBeGreaterThan(0);
    expect(stats.incidents.severity.critical).toBeGreaterThanOrEqual(1);
    expect(stats.avgResponseMinutes).toBeGreaterThan(0);
    expect(stats.avgResolutionMinutes).toBeGreaterThan(0);
  });

  it("strictly separates simulated events from genuine statistics when includeDemo is false", () => {
    const allStats = db.getAnalytics(true);
    const prodStats = db.getAnalytics(false);

    expect(allStats.incidents.total).toBeGreaterThan(prodStats.incidents.total);
    expect(prodStats.incidents.simulatedCount).toBe(allStats.incidents.simulatedCount);
  });

  it("reports multi-tier system health telemetry accurately", () => {
    const health = db.getSystemHealth();
    expect(health.status).toBe("operational");
    expect(health.backend).toBe("healthy");
    expect(health.database.usersCount).toBeGreaterThan(0);
    expect(health.database.incidentsCount).toBeGreaterThan(0);
    expect(health.realtimeSync).toBe("connected");
  });

  it("exports comprehensive system backup data snapshot", () => {
    const backup = db.exportBackup();
    expect(backup.platform).toContain("NAGRAKSHA");
    expect(backup.exportedAt).toBeDefined();
    expect(backup.users.length).toBeGreaterThan(0);
    // Guarantee that password hashes are stripped from safe backup export
    expect((backup.users[0] as unknown as Record<string, unknown>)["passwordHash"]).toBeUndefined();
    expect(backup.incidents.length).toBeGreaterThan(0);
    expect(backup.cameras.length).toBe(8);
    expect(backup.auditLogs.length).toBeGreaterThan(0);
  });
});
