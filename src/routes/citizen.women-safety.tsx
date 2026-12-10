import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Phone, Radar, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Panel, StatCard } from "@/components/nagraksha/primitives";
import { SosButton } from "@/components/nagraksha/SosButton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { EMERGENCY_CONTACTS, POLICE_STATIONS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/citizen/women-safety")({
  head: () => ({
    meta: [
      { title: "Women Safety Mode — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Women Safety Mode for Nagpur: live trip tracking, one-tap SOS, trusted contact alerts, safer route weighting and nearest police station.",
      },
      { property: "og:title", content: "Women Safety Mode — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content:
          "Live tracking, one-tap SOS and trusted contact alerts for safer travel in Nagpur.",
      },
    ],
  }),
  component: WomenSafetyPage,
});

const TOGGLES = [
  [
    "Live location sharing",
    "Streams your position to trusted contacts every 30 seconds while a trip is active.",
  ],
  [
    "Auto-SOS on route deviation",
    "Raises a check-in prompt if you leave the planned corridor for more than 4 minutes.",
  ],
  ["Shake-to-alert", "Three sharp shakes trigger a silent SOS without unlocking the phone."],
  [
    "Safer route weighting",
    "Routing prefers lit, populated and patrolled stretches even at a time cost.",
  ],
];

function WomenSafetyPage() {
  return (
    <AppShell
      role="citizen"
      title="Women Safety Mode"
      subtitle="Module 7 · live tracking, guardians and one-tap escalation"
      headerAction={<SosButton mode="women-safety" />}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Mode status"
            value="Active"
            delta="Tracking armed"
            tone="good"
            icon={<Radar className="size-4" />}
          />
          <StatCard
            label="Guardians notified on SOS"
            value={2}
            hint="Aai, Sneha"
            icon={<Users className="size-4" />}
          />
          <StatCard
            label="Nearest station"
            value="0.8 km"
            hint="Sitabuldi PS"
            icon={<ShieldCheck className="size-4" />}
          />
          <StatCard
            label="Alerts near you tonight"
            value={2}
            tone="alert"
            delta="Futala Lake, Sitabuldi"
            icon={<MapPin className="size-4" />}
          />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <Panel
            title="Live trip tracking"
            description="Your shared location trail and nearby risk zones"
          >
            <NagpurMap height={400} highlight={["Dharampeth", "Sitabuldi", "Futala Lake"]} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild>
                <Link to="/citizen/safe-route">Start a tracked trip</Link>
              </Button>
              <Button variant="outline">Share live link</Button>
            </div>
          </Panel>

          <div className="space-y-4">
            <Panel title="Safety controls" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {TOGGLES.map(([label, desc]) => (
                  <li key={label} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
                    </div>
                    <Switch defaultChecked />
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="One-tap contacts" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {EMERGENCY_CONTACTS.filter((c) => c.type !== "Official").map((c) => (
                  <li
                    key={c.number}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{c.number}</p>
                    </div>
                    <Button variant="outline" size="icon" className="size-8">
                      <Phone className="size-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="Nearest police stations" contentClassName="p-0">
              <ul className="divide-y divide-border">
                {POLICE_STATIONS.slice(0, 4).map((s) => (
                  <li key={s.id} className="px-4 py-2.5">
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.distanceKm} km · {s.phone}
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
