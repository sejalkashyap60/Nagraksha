import { describe, it, expect } from "vitest";
import { db } from "../server/db";

describe("PHASE 3 & 4: Functional CCTV Cameras & Modular AI Event Detection", () => {
  it("provides 8 registered cameras with telemetry and staged incident camera designated", () => {
    const cameras = db.getCameras();
    expect(cameras.length).toBe(8);

    const onlineCams = cameras.filter((c) => c.status === "online");
    const offlineCams = cameras.filter((c) => c.status === "offline");
    expect(onlineCams.length).toBeGreaterThan(0);
    expect(offlineCams.length).toBeGreaterThan(0);

    // Designated staged incident camera
    const stagedCam = cameras.find((c) => c.id === "CAM-SB-12");
    expect(stagedCam).toBeDefined();
    expect(stagedCam?.sampleVideoType).toBe("staged_incident");
  });

  it("triggers modular AI detection with DEMO/SIMULATED labeling and valid category details", () => {
    const categories: ("weapon" | "snatching" | "violence" | "crowd")[] = [
      "weapon",
      "snatching",
      "violence",
      "crowd",
    ];

    // Trigger weapon on CAM-RS-07
    const inc = db.triggerModularDetection("CAM-RS-07", "weapon");
    expect(inc.type).toContain("SIMULATED WEAPON DETECTION");
    expect(inc.isSimulated).toBe(true);
    expect(inc.severity).toBe("critical");
    expect(inc.camera).toBe("CAM-RS-07");
    expect(inc.status).toBe("new");
    expect(inc.confidence).toBeGreaterThan(80);
  });

  it("enforces cooldown to prevent duplicate event flood on same camera and category", () => {
    // CAM-CL-01 weapon
    const first = db.triggerModularDetection("CAM-CL-01", "weapon");
    expect(first).toBeDefined();

    // Triggering again immediately on same camera & category must throw cooldown error
    expect(() => {
      db.triggerModularDetection("CAM-CL-01", "weapon");
    }).toThrow(/Cooldown active/i);
  });

  it("updates camera status and records change", () => {
    const updated = db.updateCameraStatus("CAM-SD-05", "online");
    expect(updated.status).toBe("online");
  });
});
