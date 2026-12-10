import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel } from "@/components/nagraksha/primitives";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { AI_MODELS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/admin/models")({
  head: () => ({
    meta: [
      { title: "AI Models — NAGRAKSHA Administrator" },
      {
        name: "description",
        content:
          "Manage NAGRAKSHA AI models: hotspot risk scoring, weapon detection, violence detection, crowd density and suspicious behaviour, with accuracy and rollout controls.",
      },
      { property: "og:title", content: "AI Models — NAGRAKSHA Administrator" },
      {
        property: "og:description",
        content:
          "Model registry, accuracy and rollout controls for the NAGRAKSHA inference service.",
      },
    ],
  }),
  component: Models,
});

function Models() {
  return (
    <AppShell role="admin" title="AI models" subtitle="FastAPI inference service · model registry">
      <div className="grid gap-4 lg:grid-cols-2">
        {AI_MODELS.map((m) => (
          <Panel key={m.name} title={m.name} description={`${m.version} · ${m.type}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-display text-2xl font-semibold tabular-nums">{m.accuracy}%</p>
                <p className="text-xs text-muted-foreground">validation accuracy</p>
              </div>
              <Badge variant={m.status === "active" ? "secondary" : "outline"}>{m.status}</Badge>
            </div>
            <Progress value={m.accuracy} className="mt-3" />
            <div className="mt-4 flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium">Enabled in production</p>
                <p className="text-xs text-muted-foreground">Last trained {m.lastTrained}</p>
              </div>
              <Switch defaultChecked={m.status === "active"} />
            </div>
          </Panel>
        ))}
      </div>
    </AppShell>
  );
}
