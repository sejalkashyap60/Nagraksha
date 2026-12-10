import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  Radio,
  RefreshCw,
  Siren,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Panel, RiskBadge, StatCard } from "@/components/nagraksha/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/lib/nagraksha/session";
import {
  nagrakshaApi,
  type ApiIncident,
  type ApiCamera,
  type ApiPatrolUnit,
} from "@/lib/nagraksha/api-client";
import {
  AREAS,
  CAMERAS as FALLBACK_CAMERAS,
  DAILY_TREND,
  INCIDENTS as FALLBACK_INCIDENTS,
  MONTHLY_TREND,
  PATROL_UNITS as FALLBACK_UNITS,
  WEEKLY_TREND,
} from "@/lib/nagraksha/data";

export const Route = createFileRoute("/control-room")({
  head: () => ({
    meta: [
      { title: "Control Room Command — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "City command view for Nagpur Police Control Room: live heatmap, incident totals, patrol units, daily and weekly trends, AI risk forecasts and camera status.",
      },
      { property: "og:title", content: "Control Room Command — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content: "City-wide command picture with heatmap, trends and emergency alerts.",
      },
    ],
  }),
  component: ControlRoom,
});

const axis = { stroke: "var(--color-muted-foreground)", fontSize: 11 };
const tooltip = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--color-popover-foreground)",
};

function ControlRoom() {
  const { session } = useSession();
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);
  const [cameras, setCameras] = useState<ApiCamera[]>([]);
  const [patrolUnits, setPatrolUnits] = useState<ApiPatrolUnit[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const [incRes, camRes, unitsRes] = await Promise.all([
        nagrakshaApi.getIncidents({ includeDemo: true }),
        nagrakshaApi.getCameras(),
        nagrakshaApi.getPatrolUnits(),
      ]);
      setIncidents(incRes.incidents);
      setCameras(camRes.cameras);
      setPatrolUnits(unitsRes.units);
    } catch {
      setIncidents(FALLBACK_INCIDENTS as unknown as ApiIncident[]);
      setCameras(FALLBACK_CAMERAS as unknown as ApiCamera[]);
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

  const handleSimulateAlert = async () => {
    try {
      setLoading(true);
      const res = await nagrakshaApi.triggerDetection("CAM-SB-12", "snatching");
      toast.warning("AI Detection Broadcast [DEMO]", {
        description: `${res.incident.type} on CAM-SB-12 (Sitabuldi). Dispatched to field units.`,
      });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Trigger notice";
      toast.error("Trigger notice", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const onlineCameras = cameras.filter((c) => c.status === "online").length;
  const activeIncidents = incidents.filter((i) => i.status !== "resolved");
  const criticalCount = activeIncidents.filter((i) => i.severity === "critical").length;
  const availableUnits = patrolUnits.filter((u) => u.status === "available").length;

  return (
    <AppShell
      role="control-room"
      title="Nagpur City Command Center"
      subtitle={`Operator on Duty: ${session?.name || "Op. Meera Tambe"} · HQ Control Room · 24/7 City Picture`}
      headerAction={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-xs text-amber-500 border-amber-500/30"
            onClick={handleSimulateAlert}
            disabled={loading}
          >
            <Zap className="size-3.5" /> Simulate Chain-Snatching
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/police/incidents">Dispatch Queue</Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Urgent Alert Banner */}
        {criticalCount > 0 && activeIncidents[0] && (
          <div className="rise-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-red-400">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-red-500/20 text-red-400">
                <Siren className="size-4 animate-bounce" />
              </span>
              <div>
                <p className="font-semibold text-sm text-foreground">
                  {activeIncidents[0].type} — Camera {activeIncidents[0].camera ?? "CAM-RS-07"} —{" "}
                  {activeIncidents[0].area}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Shared canonical record. Operator review & unit coordination active.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="destructive" className="h-7 text-xs">
              <Link to="/police/incidents">Coordinate Dispatch</Link>
            </Button>
          </div>
        )}

        {/* Top telemetry cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active Incidents in City"
            value={activeIncidents.length}
            delta={`${criticalCount} critical unattended`}
            tone="alert"
            icon={<AlertTriangle className="size-4" />}
          />
          <StatCard
            label="Active Patrol Units"
            value={patrolUnits.length}
            delta={`${availableUnits} available for assignment`}
            tone="good"
            icon={<Radio className="size-4" />}
          />
          <StatCard
            label="CCTV Streams Active"
            value={`${onlineCameras} / ${cameras.length || 8}`}
            hint="1 offline, 1 degraded"
            icon={<Camera className="size-4" />}
          />
          <StatCard
            label="Emergency Alerts Open"
            value={criticalCount}
            delta="High Priority Review"
            tone="alert"
            icon={<Siren className="size-4" />}
          />
        </div>

        {/* Main Map & Live Alert Feed Split */}
        <div className="grid gap-4 xl:grid-cols-3">
          <Panel
            title="Nagpur Tactical GIS Surveillance Heatmap"
            description="Google Maps JavaScript API coordinate projection with real-time camera pins and incident hotspots"
            className="xl:col-span-2"
          >
            <NagpurMap height={400} showCameras showStations showIncidents />
          </Panel>

          {/* Canonical Emergency Alerts Feed */}
          <Panel title="Emergency Alerts (Canonical Feed)" contentClassName="p-0">
            <ul className="divide-y divide-border max-h-[400px] overflow-y-auto">
              {incidents.slice(0, 6).map((a) => (
                <li key={a.id} className="px-4 py-3 hover:bg-secondary/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium leading-snug">{a.type}</p>
                    <RiskBadge level={a.severity} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {a.area} · {a.time} · {a.camera ?? a.detectedBy}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-muted-foreground">{a.id}</span>
                    <Badge variant="outline" className="capitalize text-[10px]">
                      {a.status}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* Analytical Trends */}
        <div className="grid gap-4 xl:grid-cols-3">
          <Panel title="Today's Crime Statistics" description="By time slot across Nagpur">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={DAILY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                <XAxis dataKey="label" tick={axis} />
                <YAxis tick={axis} />
                <Tooltip contentStyle={tooltip} />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="var(--chart-1)"
                  fill="var(--chart-1)"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Panel>

          <Panel title="Weekly Trend" description="Reported vs resolved incidents">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={WEEKLY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                <XAxis dataKey="label" tick={axis} />
                <YAxis tick={axis} />
                <Tooltip contentStyle={tooltip} />
                <Bar dataKey="incidents" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" fill="var(--chart-5)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>

          <Panel title="Monthly Volume Trend" description="Rolling 8-month volume">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={MONTHLY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                <XAxis dataKey="label" tick={axis} />
                <YAxis tick={axis} />
                <Tooltip contentStyle={tooltip} />
                <Line
                  type="monotone"
                  dataKey="incidents"
                  stroke="var(--chart-4)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </Panel>
        </div>

        {/* Area Risk Forecast */}
        <Panel
          title="Area Risk Index & Dominant Pattern"
          description="Calculated from FIR history, live alerts, camera uptime and population density"
          contentClassName="p-0"
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
            {[...AREAS]
              .sort((a, b) => b.riskScore - a.riskScore)
              .slice(0, 6)
              .map((a) => (
                <div key={a.id} className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{a.name}</p>
                    <RiskBadge level={a.riskLevel} />
                  </div>
                  <p className="text-xs text-muted-foreground">{a.dominantCrime}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Score: <span className="font-mono text-foreground">{a.riskScore}</span> ·{" "}
                    {a.cameras} Cameras · {a.patrolUnits} Patrols
                  </p>
                </div>
              ))}
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
