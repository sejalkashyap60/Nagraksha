import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, MapPin, Phone, Route as RouteIcon, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { SosButton } from "@/components/nagraksha/SosButton";
import { Panel, RiskBadge, StatCard } from "@/components/nagraksha/primitives";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/nagraksha/session";
import { nagrakshaApi, type ApiCitizenReport, type ApiIncident } from "@/lib/nagraksha/api-client";
import { ALERTS, EMERGENCY_CONTACTS, POLICE_STATIONS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/citizen/")({
  head: () => ({
    meta: [
      { title: "Citizen Dashboard — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Your Nagpur safety dashboard: today's safety index, live crime heatmap, quick SOS, safe routes, nearby police stations and alerts.",
      },
      { property: "og:title", content: "Citizen Dashboard — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content: "Safety index, crime heatmap, SOS and safe route tools for Nagpur residents.",
      },
    ],
  }),
  component: CitizenDashboard,
});

function CitizenDashboard() {
  const { session } = useSession();
  const [reports, setReports] = useState<ApiCitizenReport[]>([]);
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [repRes, incRes] = await Promise.all([
          nagrakshaApi.getCitizenReports(),
          nagrakshaApi.getIncidents({ includeDemo: false }),
        ]);
        setReports(repRes.reports);
        setIncidents(incRes.incidents);
      } catch {
        // Fallback
      }
    };
    load();
    window.addEventListener("nagraksha-sync", load);
    return () => window.removeEventListener("nagraksha-sync", load);
  }, []);

  const verifiedCount = reports.filter((r) => r.status === "verified").length;
  const resolvedCount = reports.filter((r) => r.status === "resolved").length;

  return (
    <AppShell
      role="citizen"
      title={`Good day, ${session?.name || "Citizen"}`}
      subtitle={`${session?.area || "Dharampeth, Nagpur"} · Live Safety Status`}
      headerAction={<SosButton />}
    >
      <div className="space-y-4">
        <div className="card-elevated rise-in gradient-brand flex flex-col gap-4 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/60">
              Safety Index · {session?.area || "Dharampeth, Nagpur"}
            </p>
            <p className="text-display mt-2 text-4xl font-bold">
              78<span className="text-lg font-medium text-white/60">/100</span>
            </p>
            <p className="mt-1 text-sm text-white/75">
              Normal advisory level. Real-time emergency services & SOS monitoring active.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link to="/citizen/safe-route">Plan Safe Route</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/citizen/report">Report Activity</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active Alerts in City"
            value={incidents.length || 2}
            delta="Real-time advisory feed"
            tone="alert"
            icon={<Bell className="size-4" />}
          />
          <StatCard
            label="Nearest Police Station"
            value="0.8 km"
            hint="Sitabuldi PS · 42 officers"
            icon={<ShieldCheck className="size-4" />}
          />
          <StatCard
            label="Reports You Filed"
            value={reports.length}
            delta={`${verifiedCount} verified, ${resolvedCount} resolved`}
            tone="good"
            icon={<MapPin className="size-4" />}
          />
          <StatCard
            label="Emergency Contacts"
            value={EMERGENCY_CONTACTS.length}
            hint="Official Helplines (100, 1091, 108)"
            icon={<Users className="size-4" />}
          />
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <Panel
            title="Nagpur Crime Risk Heatmap"
            description="Geospatial risk score from FIR density, live alerts, and surveillance coverage"
            className="xl:col-span-2"
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/citizen/heatmap">Full Map</Link>
              </Button>
            }
          >
            <NagpurMap height={380} showCameras={false} showStations showIncidents={false} />
          </Panel>

          <div className="space-y-4">
            <Panel
              title="Recent City Alerts"
              description="Advisory safety notifications"
              contentClassName="p-0"
            >
              <ul className="divide-y divide-border">
                {ALERTS.slice(0, 4).map((a) => (
                  <li key={a.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">{a.title}</p>
                      <RiskBadge level={a.level} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {a.area} · {a.time}
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Nearby Police Stations" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {POLICE_STATIONS.slice(0, 3).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.distanceKm} km · {s.phone}
                      </p>
                    </div>
                    <Button variant="outline" size="icon" className="size-8 shrink-0">
                      <Phone className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Safe Route Planning"
            description="Multi-factor route risk assessment across Nagpur"
            action={<RouteIcon className="size-4 text-muted-foreground" />}
          >
            <p className="text-sm text-muted-foreground">
              Compare safest, balanced and fastest routes with a risk percentage derived from crime
              history, live alerts, travel time, crowd density and street lighting.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to="/citizen/safe-route">Open Route Engine</Link>
            </Button>
          </Panel>

          <Panel
            title="Citizen Reporting Program"
            description="Submit geo-tagged activity reports with photo or video evidence"
            action={<MapPin className="size-4 text-muted-foreground" />}
          >
            <p className="text-sm text-muted-foreground">
              Your submissions receive unique tracking IDs (
              <span className="font-mono text-primary">CR-XXXX</span>) and are reviewed by the
              jurisdiction police station.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to="/citizen/report">File New Report</Link>
            </Button>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
