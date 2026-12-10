import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw, ScrollText, Search } from "lucide-react";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel } from "@/components/nagraksha/primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nagrakshaApi, type ApiAuditLog } from "@/lib/nagraksha/api-client";
import { AUDIT_LOGS as FALLBACK_LOGS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/admin/logs")({
  head: () => ({
    meta: [
      { title: "Audit Logs — NAGRAKSHA Administrator" },
      {
        name: "description",
        content:
          "Immutable audit trail of operator actions, dispatches, AI detections and configuration changes across the NAGRAKSHA platform.",
      },
      { property: "og:title", content: "Audit Logs — NAGRAKSHA Administrator" },
      {
        property: "og:description",
        content: "Traceable record of every operator and system action on the platform.",
      },
    ],
  }),
  component: Logs,
});

function Logs() {
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);
  const [q, setQ] = useState("");

  const loadLogs = async () => {
    try {
      const res = await nagrakshaApi.getAuditLogs();
      setLogs(res.logs);
    } catch {
      setLogs(FALLBACK_LOGS as unknown as ApiAuditLog[]);
    }
  };

  useEffect(() => {
    loadLogs();
    window.addEventListener("nagraksha-sync", loadLogs);
    return () => window.removeEventListener("nagraksha-sync", loadLogs);
  }, []);

  const filtered = logs.filter((l) =>
    [l.id, l.actor, l.action, l.severity].join(" ").toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <AppShell
      role="admin"
      title="Audit Logs & Compliance Trail"
      subtitle="Every operator, dispatch, user provisioning and AI detection event is immutably logged"
      headerAction={
        <Button size="icon" variant="outline" className="size-9" onClick={loadLogs}>
          <RefreshCw className="size-4" />
        </Button>
      }
    >
      <Panel
        title={`${filtered.length} Audit Entries`}
        description="Chronological log of all system actions"
        contentClassName="p-0"
        action={
          <div className="relative w-56">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search audit trail…"
              className="h-8 pl-8 text-xs"
            />
          </div>
        }
      >
        <ul className="divide-y divide-border max-h-[650px] overflow-y-auto">
          {filtered.map((l) => (
            <li
              key={l.id}
              className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-secondary/40"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">{l.action}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  {l.id} · Actor: <span className="text-foreground font-medium">{l.actor}</span> ·{" "}
                  {l.time}
                </p>
              </div>
              <Badge
                variant={
                  l.severity === "critical"
                    ? "destructive"
                    : l.severity === "warning"
                      ? "outline"
                      : "secondary"
                }
                className="text-[10px] uppercase font-mono"
              >
                {l.severity}
              </Badge>
            </li>
          ))}
        </ul>
      </Panel>
    </AppShell>
  );
}
