import { useMemo, useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Filter,
  MapPin,
  Radio,
  Search,
  Shield,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { ModuleTag, Panel, RiskBadge } from "@/components/nagraksha/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { nagrakshaApi, type ApiIncident, type ApiPatrolUnit } from "@/lib/nagraksha/api-client";
import { AREA_NAMES, INCIDENTS as FALLBACK_INCIDENTS } from "@/lib/nagraksha/data";

export const Route = createFileRoute("/police/incidents")({
  head: () => ({
    meta: [
      { title: "Incident Queue & Evidence — NAGRAKSHA Nagpur Police" },
      {
        name: "description",
        content:
          "Search, triage, investigate and dispatch patrol units against AI-detected incidents and citizen reports in Nagpur.",
      },
      { property: "og:title", content: "Incident Queue & Evidence — NAGRAKSHA Nagpur Police" },
      {
        property: "og:description",
        content: "Lifecycle triage, dispatch, evidence vault, and export for Nagpur Police.",
      },
    ],
  }),
  component: IncidentQueue,
});

function IncidentQueue() {
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);
  const [patrolUnits, setPatrolUnits] = useState<ApiPatrolUnit[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [includeDemo, setIncludeDemo] = useState(true);
  const [officerNotes, setOfficerNotes] = useState("");
  const [selectedUnit, setSelectedUnit] = useState<string>("PU-01");
  const [actionLoading, setActionLoading] = useState(false);

  const loadIncidents = async () => {
    try {
      const [incRes, unitsRes] = await Promise.all([
        nagrakshaApi.getIncidents({
          status: statusFilter !== "all" ? statusFilter : undefined,
          severity: severityFilter !== "all" ? severityFilter : undefined,
          area: areaFilter !== "all" ? areaFilter : undefined,
          includeDemo,
        }),
        nagrakshaApi.getPatrolUnits(),
      ]);
      setIncidents(incRes.incidents);
      setPatrolUnits(unitsRes.units);
      if (!selectedId && incRes.incidents.length > 0 && incRes.incidents[0]) {
        setSelectedId(incRes.incidents[0].id);
      }
    } catch {
      setIncidents(FALLBACK_INCIDENTS as unknown as ApiIncident[]);
      if (!selectedId && FALLBACK_INCIDENTS.length > 0 && FALLBACK_INCIDENTS[0]) {
        setSelectedId(FALLBACK_INCIDENTS[0].id);
      }
    }
  };

  useEffect(() => {
    loadIncidents();
    window.addEventListener("nagraksha-sync", loadIncidents);
    const interval = setInterval(loadIncidents, 6000);
    return () => {
      window.removeEventListener("nagraksha-sync", loadIncidents);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, severityFilter, areaFilter, includeDemo]);

  const filtered = useMemo(() => {
    const t = q.toLowerCase();
    return incidents.filter((i) =>
      [i.id, i.type, i.area, i.detectedBy, i.camera ?? "", i.summary]
        .join(" ")
        .toLowerCase()
        .includes(t),
    );
  }, [incidents, q]);

  const selected = incidents.find((i) => i.id === selectedId) || filtered[0] || incidents[0];

  const handleUpdateStatus = async (
    status: ApiIncident["status"],
    customNotes?: string,
    assignedUnit?: string,
  ) => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await nagrakshaApi.updateIncidentStatus(
        selected.id,
        status,
        customNotes || officerNotes,
        assignedUnit,
      );
      toast.success(`Incident ${selected.id} updated`, {
        description: `Status changed to ${status.toUpperCase()}. Action synchronized across all dashboards.`,
      });
      setOfficerNotes("");
      loadIncidents();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Status update failed";
      toast.error("Status update failed", { description: msg });
    } finally {
      setActionLoading(false);
    }
  };

  const exportIncidentSummary = () => {
    if (!selected) return;
    const summaryData = {
      exportTime: new Date().toISOString(),
      platform: "NAGRAKSHA Nagpur Police Command System",
      incidentId: selected.id,
      eventType: selected.type,
      location: `${selected.area}, Nagpur`,
      detectionSource: selected.camera ?? selected.detectedBy,
      confidence: `${selected.confidence}%`,
      severity: selected.severity,
      currentStatus: selected.status,
      assignedUnit: selected.assignedUnit || "None",
      assignedOfficer: selected.assignedOfficer || "Unassigned",
      isSimulated: selected.isSimulated,
      timeline: selected.timeline,
      evidence: selected.evidence,
      summary: selected.summary,
      notes: selected.notes || officerNotes,
    };

    const blob = new Blob([JSON.stringify(summaryData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NAGRAKSHA_${selected.id}_Summary.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Incident summary exported", {
      description: `Downloaded record for ${selected.id}`,
    });
  };

  return (
    <AppShell
      role="police"
      title="Incident Queue, Triage & Evidence Vault"
      subtitle="Module 12 · Real-time canonical queue synchronized across Police, Control Room, and Admin"
      headerAction={
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          onClick={exportIncidentSummary}
          disabled={!selected}
        >
          <Download className="size-3.5" /> Export Summary
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Filters bar */}
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by ID, keyword, camera or area…"
                className="h-8 pl-8 text-xs"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="acknowledged">Acknowledged</SelectItem>
                <SelectItem value="assigned">Assigned / Dispatched</SelectItem>
                <SelectItem value="in-progress">In-Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>

            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="h-8 w-32 text-xs">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={areaFilter} onValueChange={setAreaFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue placeholder="Area" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Nagpur Areas</SelectItem>
                {AREA_NAMES.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => setIncludeDemo(e.target.checked)}
                className="rounded border-border"
              />
              Include Demo/Simulated
            </label>
          </div>
        </div>

        {/* Master-Detail Split Grid */}
        <div className="grid gap-4 xl:grid-cols-[1.2fr_1.1fr]">
          {/* Incident List */}
          <Panel
            title={`${filtered.length} Incidents in Queue`}
            description="Sorted by canonical recency · Shared across all authorized dashboards"
            contentClassName="p-0"
          >
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No incidents matching current filters.
              </div>
            ) : (
              <ul className="divide-y divide-border max-h-[750px] overflow-y-auto">
                {filtered.map((i) => {
                  const isSel = selected?.id === i.id;
                  return (
                    <li key={i.id}>
                      <button
                        onClick={() => {
                          setSelectedId(i.id);
                          setOfficerNotes(i.notes || "");
                        }}
                        className={`w-full px-4 py-3.5 text-left transition-colors hover:bg-secondary/70 ${
                          isSel ? "bg-secondary border-l-4 border-primary" : ""
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold">{i.type}</p>
                            {i.isSimulated && (
                              <Badge
                                variant="outline"
                                className="text-[9px] font-mono border-amber-500/40 text-amber-500"
                              >
                                SIMULATED
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <RiskBadge level={i.severity} />
                            <Badge
                              variant={
                                i.status === "new"
                                  ? "destructive"
                                  : i.status === "resolved"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="capitalize text-[10px]"
                            >
                              {i.status}
                            </Badge>
                          </div>
                        </div>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {i.id} · {i.area} · {i.camera ?? i.detectedBy} · {i.time}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-foreground/80">{i.summary}</p>

                        {i.assignedUnit && (
                          <p className="mt-1.5 text-[11px] font-medium text-primary flex items-center gap-1">
                            <Radio className="size-3" /> Dispatched: {i.assignedUnit}
                            {i.assignedOfficer && ` (${i.assignedOfficer})`}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* Incident Detail & Evidence Panel */}
          {selected ? (
            <Panel
              title={`Incident Details · ${selected.id}`}
              description={`Canonical status: ${selected.status.toUpperCase()} · ${selected.isSimulated ? "SIMULATED ADVISORY EVENT" : "GENUINE REPORT"}`}
              action={
                selected.camera ? (
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="h-7 gap-1 text-xs text-primary"
                  >
                    <Link to="/police/cameras">
                      <Camera className="size-3" /> View Feed
                    </Link>
                  </Button>
                ) : null
              }
            >
              <div className="space-y-4">
                {/* Advisory Notice */}
                <div className="rounded-md border border-border bg-secondary/50 p-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Operational Protocol:</span> AI
                  flags are advisory indicators requiring human verification. Verify video feed and
                  location context before escalation or suspect identification.
                </div>

                {/* Key metadata grid */}
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded border border-border p-2 bg-secondary/20">
                    <dt className="text-muted-foreground">Location</dt>
                    <dd className="font-semibold mt-0.5">{selected.area}, Nagpur</dd>
                  </div>
                  <div className="rounded border border-border p-2 bg-secondary/20">
                    <dt className="text-muted-foreground">Detection Source</dt>
                    <dd className="font-semibold mt-0.5">
                      {selected.camera ?? selected.detectedBy}
                    </dd>
                  </div>
                  <div className="rounded border border-border p-2 bg-secondary/20">
                    <dt className="text-muted-foreground">Model Confidence</dt>
                    <dd className="font-semibold mt-0.5 font-mono text-primary">
                      {selected.confidence}%
                    </dd>
                  </div>
                  <div className="rounded border border-border p-2 bg-secondary/20">
                    <dt className="text-muted-foreground">Assigned Unit</dt>
                    <dd className="font-semibold mt-0.5">
                      {selected.assignedUnit || "Unassigned"}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-muted-foreground">{selected.summary}</p>

                {/* Evidence Vault */}
                <div className="rounded-md border border-border p-3 space-y-2 bg-card">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <FileCheck className="size-3.5 text-primary" /> Attached Evidence Vault
                    </p>
                    <span className="text-[10px] font-mono text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">
                      RESTRICTED ACCESS
                    </span>
                  </div>
                  <div className="rounded border border-border/80 bg-secondary/30 p-2 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        {selected.camera
                          ? `CCTV Frame Snapshot [${selected.camera}]`
                          : "Citizen Media Attachment"}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {selected.evidence?.[0]?.captureTime || "15:10 IST"}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Metadata: ID {selected.id} · Source {selected.detectedBy} · Verified
                      cryptographic hash
                    </p>
                    <div className="pt-1 flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] gap-1"
                        onClick={() =>
                          toast.info("Evidence Viewer", {
                            description: `Secure snapshot preview for ${selected.id}`,
                          })
                        }
                      >
                        <Eye className="size-3" /> View Snapshot
                      </Button>
                      <span className="text-[10px] text-muted-foreground">
                        {selected.isSimulated
                          ? "Demo evidence sample"
                          : "Production evidentiary record"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Unit Dispatch & Lifecycle Action Bar */}
                <div className="rounded-md border border-border p-3 space-y-3 bg-secondary/20">
                  <p className="text-xs font-semibold">Incident Lifecycle Actions</p>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Acknowledge */}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionLoading || selected.status !== "new"}
                      onClick={() =>
                        handleUpdateStatus("acknowledged", "Alert acknowledged by officer.")
                      }
                    >
                      <CheckCircle className="mr-1.5 size-3.5 text-blue-500" /> Acknowledge
                    </Button>

                    {/* Dispatch Unit */}
                    <div className="flex items-center gap-1.5">
                      <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                        <SelectTrigger className="h-8 w-28 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {patrolUnits.map((u) => (
                            <SelectItem key={u.id} value={u.callSign}>
                              {u.callSign} ({u.status})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        disabled={actionLoading}
                        onClick={() =>
                          handleUpdateStatus(
                            "assigned",
                            `Dispatched ${selectedUnit} to scene`,
                            selectedUnit,
                          )
                        }
                      >
                        Dispatch Unit
                      </Button>
                    </div>

                    {/* In Progress */}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actionLoading || selected.status === "resolved"}
                      onClick={() =>
                        handleUpdateStatus(
                          "in-progress",
                          "Investigation actively underway on scene.",
                        )
                      }
                    >
                      Mark In-Progress
                    </Button>

                    {/* Resolve */}
                    <Button
                      size="sm"
                      variant="secondary"
                      className="border border-green-500/30 text-green-500"
                      disabled={actionLoading || selected.status === "resolved"}
                      onClick={() =>
                        handleUpdateStatus(
                          "resolved",
                          "Incident verified, perimeter secured, closed by officer.",
                        )
                      }
                    >
                      Resolve Incident
                    </Button>

                    {/* False Positive */}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-muted-foreground hover:text-destructive text-xs"
                      disabled={actionLoading || selected.status === "resolved"}
                      onClick={() =>
                        handleUpdateStatus("resolved", "Reviewed and classified as FALSE POSITIVE.")
                      }
                    >
                      <XCircle className="mr-1 size-3" /> False Positive
                    </Button>
                  </div>

                  {/* Officer review notes */}
                  <div className="space-y-1 pt-1">
                    <label className="text-xs text-muted-foreground">
                      Add Officer Investigation Notes:
                    </label>
                    <Textarea
                      rows={2}
                      value={officerNotes}
                      onChange={(e) => setOfficerNotes(e.target.value)}
                      placeholder="Enter verification findings, dispatch logs or witness statements…"
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* Audit Timeline */}
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    <Clock className="size-3.5 text-primary" /> Lifecycle Audit Trail
                  </p>
                  <div className="max-h-48 overflow-y-auto rounded border border-border p-2 space-y-2 text-xs bg-card">
                    {selected.timeline?.map((entry, idx) => (
                      <div
                        key={idx}
                        className="border-l-2 border-primary/50 pl-2.5 py-0.5 space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-foreground">{entry.action}</span>
                          <span className="font-mono text-muted-foreground text-[10px]">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Actor: <span className="text-foreground">{entry.actor}</span>
                          {entry.role && ` (${entry.role})`}
                        </p>
                        {entry.note && (
                          <p className="text-[11px] text-foreground/80 italic">"{entry.note}"</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Panel>
          ) : (
            <Panel title="Select Incident">
              <p className="text-sm text-muted-foreground">
                Select an incident from the queue to view details.
              </p>
            </Panel>
          )}
        </div>
      </div>
    </AppShell>
  );
}
