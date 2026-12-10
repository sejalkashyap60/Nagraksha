import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/nagraksha/AppShell";
import { ModuleTag, Panel } from "@/components/nagraksha/primitives";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Badge } from "@/components/ui/badge";
import { AREAS, CAMERAS, POLICE_STATIONS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/admin/infrastructure")({
  head: () => ({
    meta: [
      { title: "Stations, Cameras & Areas — NAGRAKSHA Administrator" },
      {
        name: "description",
        content:
          "Manage Nagpur police stations, AI camera deployments and monitored areas with thresholds and module assignments.",
      },
      { property: "og:title", content: "Stations, Cameras & Areas — NAGRAKSHA Administrator" },
      {
        property: "og:description",
        content: "Infrastructure registry for Nagpur police stations, cameras and monitored zones.",
      },
    ],
  }),
  component: Infra,
});

function Infra() {
  return (
    <AppShell role="admin" title="Stations, cameras & areas" subtitle="Infrastructure registry">
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Police stations" contentClassName="p-0">
            <ul className="divide-y divide-border">
              {POLICE_STATIONS.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.id} · {s.area} · {s.phone}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {s.officers} officers
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Cameras" contentClassName="p-0">
            <ul className="divide-y divide-border">
              {CAMERAS.map((c) => (
                <li key={c.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{c.id}</p>
                    <Badge variant={c.status === "online" ? "secondary" : "destructive"}>
                      {c.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {c.modules.map((m) => (
                      <ModuleTag key={m}>{m}</ModuleTag>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel
          title="Nagpur Infrastructure Geospatial Layout"
          description="Google Maps coordinate projection of all stations and camera installations"
        >
          <NagpurMap height={360} showCameras showStations showIncidents={false} />
        </Panel>
        <Panel title="Monitored areas" contentClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  {["ID", "Area", "Zone", "Lat", "Lng", "Risk", "Cameras", "Patrols"].map((h) => (
                    <th key={h} className="px-4 py-2 text-left font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {AREAS.map((a) => (
                  <tr key={a.id} className="hover:bg-secondary/60">
                    <td className="px-4 py-2 font-mono text-xs text-muted-foreground">{a.id}</td>
                    <td className="px-4 py-2 font-medium">{a.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{a.zone}</td>
                    <td className="px-4 py-2 font-mono text-xs">{a.lat}</td>
                    <td className="px-4 py-2 font-mono text-xs">{a.lng}</td>
                    <td className="px-4 py-2 tabular-nums">{a.riskScore}</td>
                    <td className="px-4 py-2 tabular-nums">{a.cameras}</td>
                    <td className="px-4 py-2 tabular-nums">{a.patrolUnits}</td>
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
