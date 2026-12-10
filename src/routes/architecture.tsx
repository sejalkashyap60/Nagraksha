import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/nagraksha/AppShell";
import { ModuleTag, Panel } from "@/components/nagraksha/primitives";

export const Route = createFileRoute("/architecture")({
  head: () => ({
    meta: [
      { title: "System Architecture — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Reference architecture for NAGRAKSHA: React frontend, Spring Boot API, FastAPI inference service, PostgreSQL and PostGIS, and the 13 AI decision-support modules.",
      },
      { property: "og:title", content: "System Architecture — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content: "How the NAGRAKSHA frontend, API, inference service and data layer fit together.",
      },
    ],
  }),
  component: Architecture,
});

const LAYERS = [
  {
    title: "Client layer",
    body: "React 19 + TypeScript + Tailwind + ShadCN UI. Role-aware routing for citizen, police, control room and admin workspaces.",
    tags: ["React", "TanStack Router", "Recharts"],
  },
  {
    title: "Application API",
    body: "Spring Boot REST API with JWT role claims, incident lifecycle, dispatch orchestration, SOS fan-out and audit logging.",
    tags: ["Spring Boot", "JWT", "WebSocket"],
  },
  {
    title: "AI inference service",
    body: "FastAPI service hosting the risk-scoring and vision models; returns advisory scores with confidence, never automated enforcement decisions.",
    tags: ["FastAPI", "PyTorch", "OpenCV"],
  },
  {
    title: "Data layer",
    body: "PostgreSQL with PostGIS for geospatial areas and routes, time-series incident tables, and object storage for evidence media.",
    tags: ["PostgreSQL", "PostGIS", "Redis"],
  },
];

const MODULES = [
  "Crime hotspot risk scoring",
  "Weapon detection",
  "Violence detection",
  "Crowd density",
  "Suspicious behaviour",
  "Safe route planning",
  "Women safety escort",
  "Citizen SOS",
  "Incident reporting",
  "Patrol dispatch",
  "AI safety assistant",
  "Incident triage & reports",
  "Crime analytics",
];

function Architecture() {
  return (
    <AppShell
      role="admin"
      title="System architecture"
      subtitle="Decision support, not predictive policing"
    >
      <div className="space-y-4">
        <Panel title="Design principle">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Every model output in NAGRAKSHA is advisory. Risk scores describe historical and
            environmental conditions of a place and time — never individuals. Officers remain the
            decision-makers, all AI-assisted actions are logged, and citizens can see the same
            area-level information the police see.
          </p>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          {LAYERS.map((l) => (
            <Panel key={l.title} title={l.title}>
              <p className="text-sm leading-relaxed text-muted-foreground">{l.body}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {l.tags.map((t) => (
                  <ModuleTag key={t}>{t}</ModuleTag>
                ))}
              </div>
            </Panel>
          ))}
        </div>

        <Panel title="13 modules" description="Mapped across the four workspaces">
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m, i) => (
              <li
                key={m}
                className="flex items-start gap-2 rounded-md border border-border p-2.5 text-sm"
              >
                <span className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {m}
              </li>
            ))}
          </ol>
        </Panel>

        <p className="text-sm text-muted-foreground">
          Explore the workspaces from the{" "}
          <Link to="/login" className="underline underline-offset-4">
            role selector
          </Link>
          .
        </p>
      </div>
    </AppShell>
  );
}
