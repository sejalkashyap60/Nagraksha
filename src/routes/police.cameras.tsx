import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ExternalLink,
  Filter,
  Info,
  MapPin,
  Radio,
  RefreshCw,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { CCTVFeedPlayer } from "@/components/nagraksha/CCTVFeedPlayer";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { nagrakshaApi, type ApiCamera, type ApiIncident } from "@/lib/nagraksha/api-client";
import { CAMERAS as FALLBACK_CAMERAS, INCIDENTS as FALLBACK_INCIDENTS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/police/cameras")({
  head: () => ({
    meta: [
      { title: "AI Camera Grid — NAGRAKSHA Nagpur Police" },
      {
        name: "description",
        content:
          "Monitor Nagpur AI camera feeds with weapon detection, violence detection, crowd density and suspicious behaviour modules per camera.",
      },
      { property: "og:title", content: "AI Camera Grid — NAGRAKSHA Nagpur Police" },
      {
        property: "og:description",
        content:
          "Playable CCTV video grid with modular AI detection simulation and camera health telemetry.",
      },
    ],
  }),
  component: CameraGrid,
});

function CameraGrid() {
  const [cameras, setCameras] = useState<ApiCamera[]>([]);
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);
  const [filter, setFilter] = useState<"all" | "online" | "degraded" | "offline">("all");
  const [selectedCam, setSelectedCam] = useState<ApiCamera | null>(null);
  const [detectingCategory, setDetectingCategory] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [camRes, incRes] = await Promise.all([
        nagrakshaApi.getCameras(),
        nagrakshaApi.getIncidents({ includeDemo: true }),
      ]);
      setCameras(camRes.cameras);
      setIncidents(incRes.incidents);
    } catch {
      // Graceful fallback to static data
      setCameras(
        FALLBACK_CAMERAS.map((c) => ({
          ...c,
          lat: 21.1458,
          lng: 79.0882,
          sampleVideoType:
            c.id === "CAM-SB-12" ? "staged_incident" : c.id === "CAM-RS-07" ? "crowd" : "traffic",
          hasActiveIncident: c.id === "CAM-RS-07" || c.id === "CAM-SB-12",
        })),
      );
      setIncidents(FALLBACK_INCIDENTS as unknown as ApiIncident[]);
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener("nagraksha-sync", loadData);
    const interval = setInterval(loadData, 8000);
    return () => {
      window.removeEventListener("nagraksha-sync", loadData);
      clearInterval(interval);
    };
  }, []);

  const handleTriggerDetection = async (
    cameraId: string,
    category: "weapon" | "snatching" | "violence" | "crowd",
  ) => {
    setDetectingCategory(category);
    try {
      const res = await nagrakshaApi.triggerDetection(cameraId, category);
      toast.warning("AI Incident Detected [SIMULATED]", {
        description: `${res.incident.type} flagged on ${cameraId}. Delivered to Control Room & Police Queue.`,
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Detection notice";
      toast.error("Detection notice", { description: msg });
    } finally {
      setDetectingCategory(null);
    }
  };

  const filteredCameras = cameras.filter((c) => {
    if (filter === "all") return true;
    return c.status === filter;
  });

  const onlineCount = cameras.filter((c) => c.status === "online").length;
  const offlineCount = cameras.filter((c) => c.status === "offline").length;

  return (
    <AppShell
      role="police"
      title="AI Camera Grid & Feed Monitor"
      subtitle="Modules 2–5 · Weapon, Violence, Crowd Density & Behaviour Inference"
      headerAction={
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/police/incidents">Incident Queue</Link>
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="size-9"
            onClick={loadData}
            title="Refresh Feeds"
          >
            <RefreshCw className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Prerecorded sample notice banner */}
        <div className="rounded-lg border border-border bg-secondary/50 p-3.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded bg-primary/10 text-primary">
                <Info className="size-4" />
              </span>
              <div>
                <p className="font-semibold text-foreground">
                  Prerecorded Sample Footage & Deterministic Simulation Notice
                </p>
                <p className="text-muted-foreground text-[11px] mt-0.5">
                  Feeds show simulated public space surveillance. Camera{" "}
                  <span className="font-mono text-primary font-bold">CAM-SB-12</span> is designated
                  for staged incident playback (weapon / snatching). Detection flags are advisory
                  and require human officer review.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono text-[10px]">
                {onlineCount} Online
              </Badge>
              <Badge variant="destructive" className="font-mono text-[10px]">
                {offlineCount} Offline
              </Badge>
            </div>
          </div>
        </div>

        {/* Modular AI Detection Control Strip */}
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold flex items-center gap-1.5">
                <Zap className="size-3.5 text-amber-500" /> Modular AI Detection Demonstration
                Service
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Trigger deterministic event on Camera CAM-SB-12 (Sitabuldi) or CAM-RS-07 (Railway
                Station) to test cross-role alert dispatch:
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="destructive"
                className="h-7 text-xs gap-1"
                disabled={Boolean(detectingCategory)}
                onClick={() => handleTriggerDetection("CAM-SB-12", "weapon")}
              >
                Simulate Weapon Alert
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-xs gap-1 border border-orange-500/30 text-orange-400"
                disabled={Boolean(detectingCategory)}
                onClick={() => handleTriggerDetection("CAM-SB-12", "snatching")}
              >
                Simulate Snatching
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-7 text-xs gap-1 border border-yellow-500/30 text-yellow-400"
                disabled={Boolean(detectingCategory)}
                onClick={() => handleTriggerDetection("CAM-RS-07", "violence")}
              >
                Simulate Violence
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                disabled={Boolean(detectingCategory)}
                onClick={() => handleTriggerDetection("CAM-MS-03", "crowd")}
              >
                Crowd Surge
              </Button>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="size-3.5" /> Filter Feeds:
            {(["all", "online", "degraded", "offline"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`rounded px-2 py-0.5 capitalize transition-colors ${
                  filter === s
                    ? "bg-primary text-primary-foreground font-medium"
                    : "hover:bg-secondary"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            Showing {filteredCameras.length} of {cameras.length} cameras
          </span>
        </div>

        {/* Responsive Camera Grid (6 to 8 playable CCTV feeds) */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCameras.map((cam) => {
            const hasActive = incidents.some((i) => i.camera === cam.id && i.status !== "resolved");
            const activeInc = incidents.find((i) => i.camera === cam.id && i.status !== "resolved");

            return (
              <CCTVFeedPlayer
                key={cam.id}
                id={cam.id}
                label={cam.label}
                area={cam.area}
                status={cam.status}
                modules={cam.modules}
                crowd={cam.crowd}
                uptime={cam.uptime}
                sampleType={cam.sampleVideoType || "traffic"}
                hasActiveIncident={hasActive}
                activeIncidentType={activeInc?.type}
                onTriggerDetection={(cat) => handleTriggerDetection(cam.id, cat)}
                onViewDetails={() => setSelectedCam(cam)}
              />
            );
          })}
        </div>
      </div>

      {/* Camera Details Modal */}
      {selectedCam && (
        <Dialog open={Boolean(selectedCam)} onOpenChange={() => setSelectedCam(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Camera className="size-5 text-primary" />
                {selectedCam.id} · {selectedCam.label}
              </DialogTitle>
              <DialogDescription>
                Telemetry and incident history for camera stream located in {selectedCam.area},
                Nagpur.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded border border-border p-2.5 bg-secondary/30">
                  <span className="text-muted-foreground">Status</span>
                  <p className="mt-1 font-semibold uppercase">{selectedCam.status}</p>
                </div>
                <div className="rounded border border-border p-2.5 bg-secondary/30">
                  <span className="text-muted-foreground">Uptime</span>
                  <p className="mt-1 font-semibold">{selectedCam.uptime}%</p>
                </div>
                <div className="rounded border border-border p-2.5 bg-secondary/30">
                  <span className="text-muted-foreground">Crowd Count</span>
                  <p className="mt-1 font-semibold">{selectedCam.crowd} subjects</p>
                </div>
                <div className="rounded border border-border p-2.5 bg-secondary/30">
                  <span className="text-muted-foreground">Modules</span>
                  <p className="mt-1 font-semibold">{selectedCam.modules.length} active</p>
                </div>
              </div>

              {/* Map location preview */}
              <div>
                <p className="text-xs font-semibold mb-1.5 flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" /> Geolocation Pin
                </p>
                <NagpurMap height={220} showLegend={false} />
              </div>

              {/* Recent Incidents on this camera */}
              <div>
                <p className="text-xs font-semibold mb-1.5">Linked Incidents & Detections</p>
                <div className="max-h-36 overflow-y-auto rounded border border-border divide-y divide-border text-xs">
                  {incidents.filter((i) => i.camera === selectedCam.id).length === 0 ? (
                    <p className="p-3 text-muted-foreground">
                      No recent incidents recorded on this camera.
                    </p>
                  ) : (
                    incidents
                      .filter((i) => i.camera === selectedCam.id)
                      .map((inc) => (
                        <div key={inc.id} className="p-2.5 flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{inc.type}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {inc.id} · {inc.time} · Confidence: {inc.confidence}%
                            </p>
                          </div>
                          <Badge variant="outline">{inc.status}</Badge>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AppShell>
  );
}
