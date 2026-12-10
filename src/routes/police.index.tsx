import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  FileText,
  MapPin,
  Radio,
  RefreshCw,
  Shield,
  Siren,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Panel, RiskBadge, StatCard, ModuleTag } from "@/components/nagraksha/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/lib/nagraksha/session";
import {
  nagrakshaApi,
  type ApiIncident,
  type ApiCamera,
  type ApiSosRequest,
  type ApiPatrolUnit,
} from "@/lib/nagraksha/api-client";
import {
  CAMERAS as FALLBACK_CAMERAS,
  INCIDENTS as FALLBACK_INCIDENTS,
  PATROL_RECOMMENDATIONS,
  PATROL_UNITS as FALLBACK_UNITS,
  SOS_REQUESTS as FALLBACK_SOS,
} from "@/lib/nagraksha/data";

export const Route = createFileRoute("/police/")({
  head: () => ({
    meta: [
      { title: "Police Command Dashboard — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Live AI alerts, weapon and fight detections, crowd density, SOS requests, citizen reports and patrol dispatch for Nagpur Police officers.",
      },
      { property: "og:title", content: "Police Command Dashboard — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content:
          "Operational picture for Nagpur field officers: alerts, cameras, SOS and patrol recommendations.",
      },
    ],
  }),
  component: PoliceDashboard,
});

function PoliceDashboard() {
  const { session } = useSession();
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);
  const [cameras, setCameras] = useState<ApiCamera[]>([]);
  const [sosList, setSosList] = useState<ApiSosRequest[]>([]);
  const [patrolUnits, setPatrolUnits] = useState<ApiPatrolUnit[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const [incRes, camRes, sosRes, unitsRes] = await Promise.all([
        nagrakshaApi.getIncidents({ includeDemo: true }),
        nagrakshaApi.getCameras(),
        nagrakshaApi.getSosRequests(),
        nagrakshaApi.getPatrolUnits(),
      ]);
      setIncidents(incRes.incidents);
      setCameras(camRes.cameras);
      setSosList(sosRes.sos);
      setPatrolUnits(unitsRes.units);
    } catch {
      setIncidents(FALLBACK_INCIDENTS as unknown as ApiIncident[]);
      setCameras(FALLBACK_CAMERAS as unknown as ApiCamera[]);
      setSosList(FALLBACK_SOS as unknown as ApiSosRequest[]);
      setPatrolUnits(FALLBACK_UNITS as unknown as ApiPatrolUnit[]);
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener("nagraksha-sync", loadData);
    const interval = setInterval(loadData, 7000);
    return () => {
      window.removeEventListener("nagraksha-sync", loadData);
      clearInterval(interval);
    };
  }, []);

  const handleDispatch = async (incident: ApiIncident) => {
    const availableUnit = patrolUnits.find((u) => u.status === "available") || patrolUnits[0];
    const unitCallSign = availableUnit ? availableUnit.callSign : "Alpha-1";

    try {
      await nagrakshaApi.updateIncidentStatus(
        incident.id,
        "assigned",
        `Dispatched patrol ${unitCallSign} to scene by ${session?.name || "Officer"}`,
        unitCallSign,
      );
      toast.success(`Patrol unit ${unitCallSign} dispatched`, {
        description: `Assigned to ${incident.id} (${incident.area}). ETA broadcast to Control Room.`,
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Dispatch error";
      toast.error("Dispatch error", { description: msg });
    }
  };

  const handleSimulateAlert = async () => {
    try {
      setLoading(true);
      const res = await nagrakshaApi.triggerDetection("CAM-SB-12", "weapon");
      toast.warning("AI Detection Triggered [DEMO]", {
        description: `${res.incident.type} on CAM-SB-12 (Sitabuldi). Review required.`,
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Demo trigger notice";
      toast.error("Demo trigger notice", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const activeIncidents = incidents.filter((i) => i.status !== "resolved");
  const criticalCount = activeIncidents.filter((i) => i.severity === "critical").length;
  const onlineCams = cameras.filter((c) => c.status === "online").length;
  const pendingSos = sosList.filter((s) => s.status === "pending").length;
  const availableUnits = patrolUnits.filter((u) => u.status === "available").length;

  return (
    <AppShell
      role="police"
      title="Field Command Dashboard"
      subtitle={`${session?.name || "Officer Vinay"} · Sitabuldi Division · Live Duty Shift`}
      headerAction={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-xs text-amber-500 border-amber-500/30"
            onClick={handleSimulateAlert}
            disabled={loading}
          >
            <Zap className="size-3.5" /> Simulate AI Alert
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/police/incidents">Incident Queue</Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Urgent AI Alert Banner if active critical incident */}
        {criticalCount > 0 && activeIncidents[0] && (
          <div className="rise-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-red-400">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-red-500/20 text-red-400">
                <AlertTriangle className="size-4 animate-pulse" />
              </span>
              <div>
                <p className="font-semibold text-sm text-foreground">
                  {activeIncidents[0].type} — Camera {activeIncidents[0].camera ?? "CAM-SB-12"} —{" "}
                  {activeIncidents[0].area}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {activeIncidents[0].summary} · Human officer review required before enforcement
                  action.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild size="sm" variant="destructive" className="h-7 text-xs">
                <Link to="/police/incidents">Review & Dispatch</Link>
              </Button>
            </div>
          </div>
        )}

        {/* Top Operational Stats */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active Incident Alerts"
            value={activeIncidents.length}
            delta={`${criticalCount} critical unattended`}
            tone="alert"
            icon={<AlertTriangle className="size-4" />}
          />
          <StatCard
            label="CCTV Streams Online"
            value={`${onlineCams} / ${cameras.length || 8}`}
            hint="1 offline · CAM-HR-02"
            icon={<Camera className="size-4" />}
          />
          <StatCard
            label="Open SOS Requests"
            value={pendingSos}
            delta="Live mobile alerts"
            tone={pendingSos > 0 ? "alert" : "good"}
            icon={<Siren className="size-4" />}
          />
          <StatCard
            label="Patrol Units on Duty"
            value={patrolUnits.length}
            delta={`${availableUnits} available for dispatch`}
            tone="good"
            icon={<Users className="size-4" />}
          />
        </div>

        {/* Live AI Detections & SOS Split */}
        <div className="grid gap-4 xl:grid-cols-3">
          <Panel
            title="Live AI Detections & Reports"
            description="Canonical events synchronized with Control Room and Admin"
            className="xl:col-span-2"
            contentClassName="p-0"
            action={
              <Button asChild size="sm" variant="outline">
                <Link to="/police/incidents">View All</Link>
              </Button>
            }
          >
            <ul className="divide-y divide-border">
              {incidents.slice(0, 5).map((i) => (
                <li
                  key={i.id}
                  className="rise-in flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{i.type}</p>
                      <RiskBadge level={i.severity} />
                      <ModuleTag>{i.confidence}% conf</ModuleTag>
                      {i.isSimulated && (
                        <Badge
                          variant="outline"
                          className="text-[9px] font-mono border-amber-500/30 text-amber-500"
                        >
                          DEMO
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {i.id} · {i.area} · {i.camera ?? i.detectedBy} · {i.time}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{i.summary}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="capitalize text-xs">
                      {i.status}
                    </Badge>
                    {i.status === "new" && (
                      <Button
                        size="sm"
                        variant="default"
                        className="h-7 text-xs"
                        onClick={() => handleDispatch(i)}
                      >
                        Dispatch
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <div className="space-y-4">
            {/* SOS Requests Panel */}
            <Panel title="Emergency SOS Queue" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {sosList.slice(0, 4).map((s) => (
                  <li key={s.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{s.citizenName}</p>
                      <Badge variant={s.status === "pending" ? "destructive" : "secondary"}>
                        {s.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {s.id} · {s.area} · {s.time} ·{" "}
                      {s.mode === "women-safety" ? "Women Safety Mode" : "General Emergency"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-primary">
                      GPS: {s.coords[0].toFixed(4)}° N, {s.coords[1].toFixed(4)}° E
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>

            {/* Patrol Units Status */}
            <Panel title="Patrol Unit Telemetry" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {patrolUnits.map((u) => (
                  <li key={u.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-foreground">{u.callSign}</p>
                      <p className="text-muted-foreground">
                        {u.area} · {u.officers} personnel
                      </p>
                    </div>
                    <Badge
                      variant={u.status === "available" ? "secondary" : "outline"}
                      className="text-[10px] capitalize"
                    >
                      {u.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>

        {/* Live Nagpur Map */}
        <Panel
          title="Nagpur Tactical Surveillance Map"
          description="Google Maps JavaScript API coordinate projection with real-time camera pins and incident hotspots"
        >
          <NagpurMap height={380} showCameras showStations showIncidents />
        </Panel>
      </div>
    </AppShell>
  );
}
