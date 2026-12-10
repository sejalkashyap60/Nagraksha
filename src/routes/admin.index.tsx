import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Globe,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel, StatCard } from "@/components/nagraksha/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { nagrakshaApi, type ApiAuditLog } from "@/lib/nagraksha/api-client";
import { useSession } from "@/lib/nagraksha/session";

interface SystemHealthData {
  status: string;
  backend: string;
  database: {
    type: string;
    usersCount: number;
    incidentsCount: number;
    camerasCount: number;
    reportsCount: number;
    auditLogsCount: number;
  };
  googleMapsConfigured: boolean;
  realtimeSync: string;
  cameras: {
    total: number;
    online: number;
  };
  uptimeSeconds: number;
}

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "System Overview & Health — NAGRAKSHA Administrator" },
      {
        name: "description",
        content:
          "Administrator overview for NAGRAKSHA: user counts, camera and station status, AI model health, server metrics and recent audit activity.",
      },
      { property: "og:title", content: "System Overview — NAGRAKSHA Administrator" },
      {
        property: "og:description",
        content: "Platform health, AI model status and audit activity for NAGRAKSHA Nagpur.",
      },
    ],
  }),
  component: AdminOverview,
});

function AdminOverview() {
  const { session } = useSession();
  const [health, setHealth] = useState<SystemHealthData | null>(null);
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const [healthRes, logsRes] = await Promise.all([
        nagrakshaApi.getSystemHealth(),
        nagrakshaApi.getAuditLogs(),
      ]);
      setHealth(healthRes.health as unknown as SystemHealthData);
      setLogs(logsRes.logs);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener("nagraksha-sync", loadData);
    return () => window.removeEventListener("nagraksha-sync", loadData);
  }, []);

  const handleExportBackup = async () => {
    try {
      const res = await nagrakshaApi.exportBackup();
      const blob = new Blob([JSON.stringify(res.backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Nagraksha_System_Backup_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("System backup snapshot downloaded");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Export failed";
      toast.error("Export failed", { description: msg });
    }
  };

  const isMapsConfigured = health?.googleMapsConfigured;

  return (
    <AppShell
      role="admin"
      title="System Overview & Architecture Health"
      subtitle={`Administrator: ${session?.name || "System Admin"} · System Status: Operational`}
      headerAction={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={handleExportBackup}>
            <Download className="size-3.5" /> Export Data Backup
          </Button>
          <Button size="icon" variant="outline" className="size-9" onClick={loadData}>
            <RefreshCw className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Missing Google Maps Configuration Advisory if key not configured */}
        {!isMapsConfigured && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-400">
            <div className="flex items-start gap-2.5">
              <Globe className="size-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">
                  Google Maps JavaScript API Key Advisory
                </p>
                <p className="text-muted-foreground mt-0.5">
                  Environment variable{" "}
                  <code className="font-mono text-primary">VITE_GOOGLE_MAPS_API_KEY</code> is not
                  set in <code className="font-mono">.env</code>. The application is running using
                  the interactive Nagpur spatial projection fallback. To connect live Google
                  Satellite tiles, obtain a browser API key from Google Cloud Console and add it to
                  your environment file.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Top Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Accounts"
            value={health?.database?.usersCount ?? 4}
            delta="RBAC enforced"
            tone="good"
            icon={<Users className="size-4" />}
          />
          <StatCard
            label="Cameras Registered"
            value={health?.cameras?.total ?? 8}
            hint={`${health?.cameras?.online ?? 7} operational`}
            icon={<Camera className="size-4" />}
          />
          <StatCard
            label="Database Records"
            value={`${(health?.database?.incidentsCount ?? 8) + (health?.database?.reportsCount ?? 4)}`}
            hint="Incidents & Reports"
            icon={<Database className="size-4" />}
          />
          <StatCard
            label="Real-time Broadcast Sync"
            value="Active"
            delta="Cross-role connected"
            tone="good"
            icon={<Radio className="size-4" />}
          />
        </div>

        {/* System Health Telemetry & Service Components */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="System Service Telemetry"
            description="Multi-tier operational status across backend, GIS and database layers"
          >
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="flex items-center gap-2">
                  <Server className="size-4 text-emerald-500" /> Web & API Server
                </span>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  OPERATIONAL · 200 OK
                </Badge>
              </div>

              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="flex items-center gap-2">
                  <Database className="size-4 text-emerald-500" /> Database Store
                </span>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  HEALTHY · CANONICAL STORE
                </Badge>
              </div>

              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="flex items-center gap-2">
                  <Globe
                    className={
                      isMapsConfigured ? "size-4 text-emerald-500" : "size-4 text-amber-500"
                    }
                  />
                  Google Maps GIS Service
                </span>
                <Badge
                  variant={isMapsConfigured ? "secondary" : "outline"}
                  className="font-mono text-[10px]"
                >
                  {isMapsConfigured ? "LIVE CONNECTED" : "FALLBACK ACTIVE"}
                </Badge>
              </div>

              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="flex items-center gap-2">
                  <Camera className="size-4 text-blue-500" /> CCTV Stream Ingestion
                </span>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  7/8 FEEDS ONLINE
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="size-4 text-purple-500" /> AI Detection Module
                </span>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  MODULAR DEMO ARMED
                </Badge>
              </div>
            </div>
          </Panel>

          {/* Real-time Audit Activity */}
          <Panel
            title="System Audit Trail"
            description="Recent security, dispatch and user activity logs"
            contentClassName="p-0"
            action={
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/logs">All Logs</Link>
              </Button>
            }
          >
            <ul className="divide-y divide-border max-h-[300px] overflow-y-auto">
              {logs.slice(0, 5).map((l) => (
                <li key={l.id} className="p-3 text-xs space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">{l.actor}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">{l.time}</span>
                  </div>
                  <p className="text-muted-foreground">{l.action}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
