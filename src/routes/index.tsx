import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Camera,
  Cpu,
  MapPin,
  Radio,
  Route as RouteIcon,
  Shield,
  ShieldAlert,
  Siren,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { AREAS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NAGRAKSHA — AI Crime Risk & Emergency Response for Nagpur" },
      {
        name: "description",
        content:
          "NAGRAKSHA is a smart-city decision support platform for Nagpur: crime risk heatmaps, AI CCTV analytics, safe routes, SOS response and police dashboards.",
      },
      {
        property: "og:title",
        content: "NAGRAKSHA — AI Crime Risk & Emergency Response for Nagpur",
      },
      {
        property: "og:description",
        content:
          "Crime risk estimation, suspicious-activity detection, safe route guidance and real-time police command dashboards for Nagpur City.",
      },
    ],
  }),
  component: Landing,
});

const MODULES = [
  {
    icon: MapPin,
    title: "Crime Hotspot Risk",
    body: "Gradient-boosted risk scoring from location, time, weather, crowd, festivals and historic FIR density.",
  },
  {
    icon: ShieldAlert,
    title: "Weapon Detection",
    body: "YOLOv8 inference on CCTV streams flags knives, firearms and rods with confidence scores.",
  },
  {
    icon: Activity,
    title: "Violence Detection",
    body: "CNN + LSTM video classifier recognises fights, robbery and assault patterns.",
  },
  {
    icon: Users,
    title: "Crowd Density",
    body: "Density regression counts people per frame and raises alerts on threshold breach.",
  },
  {
    icon: Camera,
    title: "Suspicious Behaviour",
    body: "Loitering, running, restricted-area entry, abandoned bags and aggression cues.",
  },
  {
    icon: RouteIcon,
    title: "Safe Route Guidance",
    body: "Routes ranked by risk percentage using live alerts, time of travel, crowd and lighting.",
  },
  {
    icon: Siren,
    title: "Emergency SOS",
    body: "One-tap SOS stores GPS, notifies control room and alerts personal contacts.",
  },
  {
    icon: BarChart3,
    title: "Crime Analytics",
    body: "Daily, weekly, monthly and yearly trends with area ranking and crime type mix.",
  },
  {
    icon: Cpu,
    title: "AI Incident Reports",
    body: "Auto-drafted incident records with detected event, confidence, camera and recommended action.",
  },
];

const ROLES = [
  {
    to: "/citizen",
    label: "Citizen Portal",
    desc: "Heatmap, safe routes, SOS, reporting, women safety mode.",
    icon: Shield,
  },
  {
    to: "/police",
    label: "Police Officer",
    desc: "Live alerts, incident queue, camera grid, patrol dispatch.",
    icon: ShieldAlert,
  },
  {
    to: "/control-room",
    label: "Control Room",
    desc: "City-wide command view, trends, camera health, emergencies.",
    icon: Radio,
  },
  {
    to: "/admin",
    label: "Administrator",
    desc: "Users, stations, cameras, AI models, roles and audit logs.",
    icon: Cpu,
  },
];

function Landing() {
  const critical = AREAS.filter((a) => a.riskLevel === "critical").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-8">
          <span className="grid size-9 place-items-center rounded-md gradient-brand">
            <Shield className="size-4.5 text-white" />
          </span>
          <div className="flex-1">
            <p className="text-display text-sm font-bold tracking-tight">NAGRAKSHA</p>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Nagpur Smart City
            </p>
          </div>
          <Button asChild size="sm">
            <Link to="/login">Enter Platform</Link>
          </Button>
        </div>
      </header>

      <section className="border-b border-border">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:px-8 lg:py-20">
          <div className="rise-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-risk-low" />
              Decision support · not predictive policing
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
              AI-assisted crime risk &amp; emergency response for Nagpur City
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground">
              NAGRAKSHA estimates area-level crime risk from historical data, detects suspicious
              activity on CCTV, guides citizens along safer routes and gives Nagpur Police a live
              operational picture. Every AI output is advisory and requires officer verification.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/login">Open a role dashboard</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/architecture">System architecture</Link>
              </Button>
            </div>
            <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-border pt-6">
              {[
                ["12", "Monitored zones"],
                ["211", "AI cameras"],
                [String(critical), "Critical zones now"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="text-display text-2xl font-semibold tabular-nums">{v}</dt>
                  <dd className="text-xs text-muted-foreground">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card-elevated p-3">
            <NagpurMap height={430} />
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-secondary/30">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
          <h2 className="text-2xl font-semibold sm:text-3xl">Thirteen operational modules</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Each module is exposed through the Spring Boot API layer and served by the FastAPI
            inference microservice, so components can be deployed and scaled independently.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <div key={m.title} className="card-elevated p-5">
                <span className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary">
                  <m.icon className="size-4.5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold">{m.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
        <h2 className="text-2xl font-semibold sm:text-3xl">Four role-based workspaces</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((r) => (
            <Link
              key={r.to}
              to={r.to}
              className="card-elevated group p-5 transition-transform hover:-translate-y-1"
            >
              <span className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary">
                <r.icon className="size-4.5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold">{r.label}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{r.desc}</p>
              <span className="mt-3 inline-block text-xs font-medium text-primary">
                Open workspace →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 py-8 text-xs text-muted-foreground lg:px-8">
          NAGRAKSHA · Prototype decision-support platform for Nagpur City, Maharashtra. Data shown
          is synthetic sample data for demonstration to civic and police stakeholders.
        </div>
      </footer>
    </div>
  );
}
