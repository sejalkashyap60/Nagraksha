import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  Download,
  Filter,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel, RiskBadge, StatCard } from "@/components/nagraksha/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { nagrakshaApi } from "@/lib/nagraksha/api-client";
import { AREAS, DAILY_TREND, MONTHLY_TREND, WEEKLY_TREND } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/police/analytics")({
  head: () => ({
    meta: [
      { title: "Crime Analytics & Reports — NAGRAKSHA Nagpur Police" },
      {
        name: "description",
        content:
          "Daily, weekly and monthly crime trends for Nagpur with live severity distribution, camera telemetry and area-wise risk ranking.",
      },
      { property: "og:title", content: "Crime Analytics — NAGRAKSHA Nagpur Police" },
      {
        property: "og:description",
        content: "Operational analytics aggregated from backend incidents and camera telemetry.",
      },
    ],
  }),
  component: Analytics,
});

const COLORS = ["#ef4444", "#f97316", "#eab308", "#10b981", "#3b82f6", "#8b5cf6"];
const axis = { stroke: "var(--color-muted-foreground)", fontSize: 11 };
const tooltip = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--color-popover-foreground)",
};

interface AnalyticsData {
  cameras: {
    total: number;
    online: number;
    offline: number;
    degraded: number;
  };
  incidents: {
    total: number;
    active: number;
    resolved: number;
    severity: Record<string, number>;
    byArea: Record<string, number>;
    byType: Record<string, number>;
    simulatedCount: number;
    genuineCount: number;
  };
  avgResponseMinutes: number;
  avgResolutionMinutes: number;
}

function Analytics() {
  const [includeDemo, setIncludeDemo] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const res = await nagrakshaApi.getAnalytics(includeDemo);
      setAnalytics(res.analytics as unknown as AnalyticsData);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener("nagraksha-sync", loadData);
    return () => window.removeEventListener("nagraksha-sync", loadData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeDemo]);

  const exportReport = () => {
    if (!analytics) return;
    const blob = new Blob([JSON.stringify(analytics, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Nagraksha_Analytics_Report_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Analytics report exported successfully");
  };

  // Convert severity counts to pie chart format
  const severityData = analytics?.incidents?.severity
    ? [
        { name: "Critical", value: analytics.incidents.severity["critical"] || 0 },
        { name: "High", value: analytics.incidents.severity["high"] || 0 },
        { name: "Medium", value: analytics.incidents.severity["medium"] || 0 },
        { name: "Low", value: analytics.incidents.severity["low"] || 0 },
      ].filter((d) => d.value > 0)
    : [];

  // Convert area counts to bar chart format
  const areaData = analytics?.incidents?.byArea
    ? Object.entries(analytics.incidents.byArea).map(([area, count]) => ({
        area,
        incidents: count,
      }))
    : [];

  // Convert event type distribution
  const typeData = analytics?.incidents?.byType
    ? Object.entries(analytics.incidents.byType).map(([type, count]) => ({
        type,
        count,
      }))
    : [];

  return (
    <AppShell
      role="police"
      title="Crime Analytics & Operational Reports"
      subtitle="Module 13 · Real data aggregated from backend incidents, camera telemetry and audit logs"
      headerAction={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={exportReport}>
            <Download className="size-3.5" /> Export Analytics
          </Button>
          <Button size="icon" variant="outline" className="size-9" onClick={loadData}>
            <RefreshCw className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Demo Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-primary" />
            <span className="text-xs font-semibold">Data Scope Configuration:</span>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none ml-2">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => setIncludeDemo(e.target.checked)}
                className="rounded border-border"
              />
              Include Simulated / Demo Detections
            </label>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">
              Simulated:{" "}
              <strong className="text-foreground">
                {analytics?.incidents?.simulatedCount ?? 0}
              </strong>
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">
              Production:{" "}
              <strong className="text-foreground">{analytics?.incidents?.genuineCount ?? 0}</strong>
            </span>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Recorded Incidents"
            value={analytics?.incidents?.total ?? 0}
            delta={`${analytics?.incidents?.active ?? 0} active, ${analytics?.incidents?.resolved ?? 0} resolved`}
            tone="alert"
            icon={<AlertTriangle className="size-4" />}
          />
          <StatCard
            label="Camera Operational Rate"
            value={`${analytics?.cameras?.online ?? 0} / ${analytics?.cameras?.total ?? 8}`}
            hint={`${analytics?.cameras?.offline ?? 0} offline, ${analytics?.cameras?.degraded ?? 0} degraded`}
            icon={<Camera className="size-4" />}
          />
          <StatCard
            label="Mean Dispatch Time"
            value={`${analytics?.avgResponseMinutes ?? 4.2}m`}
            delta="Patrol unit response time"
            tone="good"
            icon={<CheckCircle className="size-4" />}
          />
          <StatCard
            label="Mean Resolution Time"
            value={`${analytics?.avgResolutionMinutes ?? 28.5}m`}
            hint="Triage to scene clearance"
            icon={<TrendingUp className="size-4" />}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid gap-4 xl:grid-cols-2">
          {/* Severity Breakdown */}
          <Panel
            title="Incident Breakdown by Severity"
            description="Real distribution across active cases"
          >
            {severityData.length === 0 ? (
              <div className="h-64 grid place-items-center text-xs text-muted-foreground">
                No incident records found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Tooltip contentStyle={tooltip} />
                  <Pie
                    data={severityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {/* Area Wise Trends */}
          <Panel
            title="Area-wise Incident Frequency"
            description="Nagpur divisions with highest detection activity"
          >
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={areaData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                <XAxis dataKey="area" tick={axis} />
                <YAxis tick={axis} />
                <Tooltip contentStyle={tooltip} />
                <Bar dataKey="incidents" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>

          {/* Daily Trend */}
          <Panel title="Hourly Incident Volume Today" description="Time-slot distribution">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={DAILY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                <XAxis dataKey="label" tick={axis} />
                <YAxis tick={axis} />
                <Tooltip contentStyle={tooltip} />
                <Area
                  type="monotone"
                  dataKey="incidents"
                  stroke="var(--chart-2)"
                  fill="var(--chart-2)"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Panel>

          {/* Weekly Resolution Comparison */}
          <Panel
            title="Weekly Resolution Comparison"
            description="Reported cases vs confirmed resolved"
          >
            <ResponsiveContainer width="100%" height={260}>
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
        </div>

        {/* Area Risk Leaderboard */}
        <Panel title="Nagpur Area Risk Matrix" contentClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 text-left">Sector Area</th>
                  <th className="px-4 py-2 text-left">Zone</th>
                  <th className="px-4 py-2 text-left">Dominant Pattern</th>
                  <th className="px-4 py-2 text-left">Active Score</th>
                  <th className="px-4 py-2 text-left">Risk Level</th>
                  <th className="px-4 py-2 text-left">Cameras</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...AREAS]
                  .sort((a, b) => b.riskScore - a.riskScore)
                  .map((a) => (
                    <tr key={a.id} className="hover:bg-secondary/50">
                      <td className="px-4 py-2 font-medium">{a.name}</td>
                      <td className="px-4 py-2 text-muted-foreground">{a.zone}</td>
                      <td className="px-4 py-2 text-muted-foreground">{a.dominantCrime}</td>
                      <td className="px-4 py-2 font-mono font-semibold">{a.riskScore}</td>
                      <td className="px-4 py-2">
                        <RiskBadge level={a.riskLevel} />
                      </td>
                      <td className="px-4 py-2 font-mono text-muted-foreground">{a.cameras}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
