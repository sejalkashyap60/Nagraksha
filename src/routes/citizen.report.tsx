import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import {
  Image as ImageIcon,
  Send,
  Upload,
  Video,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/nagraksha/AppShell";
import { Panel } from "@/components/nagraksha/primitives";
import { SosButton } from "@/components/nagraksha/SosButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AREA_NAMES } from "@/lib/nagraksha/data";
import { nagrakshaApi, type ApiCitizenReport } from "@/lib/nagraksha/api-client";
import { useSession } from "@/lib/nagraksha/session";

export const Route = createFileRoute("/citizen/report")({
  head: () => ({
    meta: [
      { title: "Report Suspicious Activity — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Report suspicious activity in Nagpur with photo or video evidence, location and description. Track status from submitted to verified to resolved.",
      },
      { property: "og:title", content: "Report Suspicious Activity — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content:
          "Submit geo-tagged reports with media evidence and track their verification status.",
      },
    ],
  }),
  component: ReportPage,
});

const STATUS_STYLE: Record<ApiCitizenReport["status"], string> = {
  submitted: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  verified: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

type FormValues = { title: string; description: string };

function ReportPage() {
  const { session } = useSession();
  const [reports, setReports] = useState<ApiCitizenReport[]>([]);
  const [area, setArea] = useState("Sitabuldi");
  const [type, setType] = useState("Suspicious person / loitering");
  const [media, setMedia] = useState<ApiCitizenReport["media"]>("none");
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset } = useForm<FormValues>({
    defaultValues: { title: "", description: "" },
  });

  const loadReports = async () => {
    try {
      const res = await nagrakshaApi.getCitizenReports();
      setReports(res.reports);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadReports();
    window.addEventListener("nagraksha-sync", loadReports);
    return () => window.removeEventListener("nagraksha-sync", loadReports);
  }, []);

  const submit = async (v: FormValues) => {
    const trimmedTitle = v.title.trim() || type;
    const trimmedDesc = v.description.trim();

    if (!trimmedDesc || trimmedDesc.length < 5) {
      toast.error("Please provide a descriptive explanation (minimum 5 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await nagrakshaApi.submitCitizenReport({
        title: trimmedTitle,
        area,
        media,
        description: trimmedDesc,
      });

      toast.success(`Report ${res.report.id} submitted to Nagpur Police`, {
        description: "Your report is queued for officer verification. Tracking ID generated.",
      });
      reset();
      setMedia("none");
      loadReports();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed";
      toast.error("Submission failed", { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      role="citizen"
      title="Report Suspicious Activity"
      subtitle="Module 10 · Citizen reporting with geo-tagging & evidence upload"
      headerAction={<SosButton />}
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        {/* New Report Form */}
        <Panel
          title="File Official Report"
          description="Reports are geo-tagged and assigned to the jurisdictional police station"
        >
          <form className="space-y-4" onSubmit={handleSubmit(submit)}>
            <div className="space-y-1.5">
              <Label htmlFor="title">Report Title</Label>
              <Input
                id="title"
                placeholder="e.g. Group loitering near SBI ATM late night"
                {...register("title")}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Activity Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "Suspicious person / loitering",
                      "Harassment / eve-teasing",
                      "Theft or snatching",
                      "Violence / altercation",
                      "Abandoned object / bag",
                      "Unsafe infrastructure / lighting",
                    ].map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Location in Nagpur</Label>
                <Select value={area} onValueChange={setArea}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AREA_NAMES.map((n) => (
                      <SelectItem key={n} value={n}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Detailed Description</Label>
              <Textarea
                id="description"
                rows={4}
                placeholder="Provide specific details: time, visible description of subjects, direction of movement, landmarks…"
                {...register("description", { required: true })}
              />
            </div>

            {/* Media Attachment Selector */}
            <div className="space-y-1.5">
              <Label>Attach Media Evidence</Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={media === "image" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMedia("image")}
                  className="gap-1.5 text-xs"
                >
                  <ImageIcon className="size-3.5" /> Photo Evidence Attached
                </Button>
                <Button
                  type="button"
                  variant={media === "video" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMedia("video")}
                  className="gap-1.5 text-xs"
                >
                  <Video className="size-3.5" /> Video Clip Attached
                </Button>
                <Button
                  type="button"
                  variant={media === "none" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setMedia("none")}
                  className="text-xs"
                >
                  No Media
                </Button>
              </div>
              {media !== "none" && (
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1">
                  <CheckCircle2 className="size-3 text-green-500" /> Demo media token will be
                  encrypted and linked to report record.
                </p>
              )}
            </div>

            <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
              <Send className="mr-2 size-4" />
              {submitting ? "Submitting to Police..." : "Submit Report to Nagpur Police"}
            </Button>
          </form>
        </Panel>

        {/* User's Submitted Reports History */}
        <Panel
          title="Your Submitted Reports"
          description={`Logged in as ${session?.name || "Citizen"} · Only your submissions are visible`}
          contentClassName="p-0"
        >
          {reports.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              You have not filed any reports yet. Submissions will appear here with live tracking.
            </div>
          ) : (
            <ul className="divide-y divide-border max-h-[520px] overflow-y-auto">
              {reports.map((r) => (
                <li key={r.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-primary font-bold">{r.id}</span>
                      <p className="text-sm font-semibold text-foreground">{r.title}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] capitalize ${STATUS_STYLE[r.status]}`}
                    >
                      {r.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                    <span>
                      {r.area} · {r.time}
                    </span>
                    <span className="font-mono">Media: {r.media}</span>
                  </div>

                  {r.reviewNotes && (
                    <div className="rounded bg-secondary/50 p-2 text-[11px] text-foreground/80 mt-1">
                      <span className="font-semibold text-primary">Officer Note:</span>{" "}
                      {r.reviewNotes}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
