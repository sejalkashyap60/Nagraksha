import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Panel, RiskBadge } from "@/components/nagraksha/primitives";
import { SosButton } from "@/components/nagraksha/SosButton";
import { AREAS } from "@/lib/nagraksha/data";
import type { Area } from "@/lib/nagraksha/types";

export const Route = createFileRoute("/citizen/heatmap")({
  head: () => ({
    meta: [
      { title: "Nagpur Crime Heatmap — NAGRAKSHA" },
      {
        name: "description",
        content:
          "Interactive Nagpur crime risk heatmap across Sitabuldi, Sadar, Civil Lines, Medical Square, IT Park and more, colour coded by risk score.",
      },
      { property: "og:title", content: "Nagpur Crime Heatmap — NAGRAKSHA" },
      {
        property: "og:description",
        content:
          "Area-wise crime risk scores for Nagpur City, updated from historical data and live alerts.",
      },
    ],
  }),
  component: HeatmapPage,
});

function HeatmapPage() {
  const [selected, setSelected] = useState<Area>(AREAS[0]!);

  return (
    <AppShell
      role="citizen"
      title="Crime risk heatmap"
      subtitle="12 monitored zones across Nagpur · risk recalculated every 15 minutes"
      headerAction={<SosButton />}
    >
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Nagpur risk grid" description="Tap any zone for details">
          <NagpurMap height={520} onSelect={setSelected} />
        </Panel>

        <div className="space-y-4">
          <Panel title={selected.name} description={`${selected.zone} zone · ${selected.id}`}>
            <div className="flex items-center justify-between">
              <p className="text-display text-4xl font-bold tabular-nums">{selected.riskScore}</p>
              <RiskBadge level={selected.riskLevel} />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              {[
                ["Dominant crime type", selected.dominantCrime],
                ["Population served", selected.population.toLocaleString("en-IN")],
                ["AI cameras", String(selected.cameras)],
                ["Patrol units assigned", String(selected.patrolUnits)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-border pb-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Risk is an estimate of exposure, not a prediction of a specific crime. It should not
              be used to profile people or communities.
            </p>
          </Panel>

          <Panel title="Area ranking" contentClassName="p-0">
            <ul className="max-h-80 divide-y divide-border overflow-y-auto">
              {[...AREAS]
                .sort((a, b) => b.riskScore - a.riskScore)
                .map((a, i) => (
                  <li key={a.id}>
                    <button
                      onClick={() => setSelected(a)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-secondary"
                    >
                      <span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                      <span className="flex-1 text-sm font-medium">{a.name}</span>
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {a.riskScore}
                      </span>
                      <RiskBadge level={a.riskLevel} />
                    </button>
                  </li>
                ))}
            </ul>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
