import { useState } from "react";
import { Siren } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { nagrakshaApi } from "@/lib/nagraksha/api-client";
import { useSession } from "@/lib/nagraksha/session";

export function SosButton({
  mode = "general",
  area = "Dharampeth",
}: {
  mode?: "general" | "women-safety";
  area?: string;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { session } = useSession();

  const trigger = async () => {
    setSubmitting(true);
    try {
      const res = await nagrakshaApi.submitSos(area, mode);
      setOpen(false);
      toast.error(`EMERGENCY: ${res.sos.id} Dispatched`, {
        description: `Live GPS broadcast to Nagpur Police Control Room. Canonical Incident ${res.incident.id} created in Officer Queue.`,
        duration: 8000,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "SOS failed";
      toast.error("SOS trigger error", { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" className="pulse-alert gap-2 font-semibold shadow-lg">
          <Siren className="size-4 animate-bounce" /> Emergency SOS
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-destructive flex items-center gap-2">
            <Siren className="size-5" /> Confirm Emergency SOS Activation?
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2 text-foreground/80">
            <p>
              This action immediately shares your location with the Nagpur Police Central Control
              Room, dispatches nearby patrol units, and creates a critical priority incident in the
              officer queue.
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              User: {session?.name || "Citizen"} · Sector: {area}, Nagpur · Mode:{" "}
              {mode === "women-safety" ? "Women Safety Priority" : "General SOS"}
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              trigger();
            }}
            disabled={submitting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {submitting ? "Broadcasting SOS..." : "ACTIVATE SOS NOW"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
