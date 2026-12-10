import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Radio,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RiskLevel } from "@/lib/nagraksha/types";

export interface CCTVFeedProps {
  id: string;
  label: string;
  area: string;
  status: "online" | "offline" | "degraded";
  modules: string[];
  crowd: number;
  uptime: number;
  sampleType?: "traffic" | "crowd" | "pedestrian" | "staged_incident" | undefined;
  hasActiveIncident?: boolean | undefined;
  activeIncidentType?: string | undefined;
  onTriggerDetection?:
    ((category: "weapon" | "snatching" | "violence" | "crowd") => void) | undefined;
  onViewDetails?: (() => void) | undefined;
}

export function CCTVFeedPlayer({
  id,
  label,
  area,
  status,
  modules,
  crowd,
  uptime,
  sampleType = "traffic",
  hasActiveIncident = false,
  activeIncidentType,
  onTriggerDetection,
  onViewDetails,
}: CCTVFeedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  const [incidentFlash, setIncidentFlash] = useState(hasActiveIncident);

  // Live CCTV timestamp
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(now.toISOString().replace("T", " ").substring(0, 19) + " IST");
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update incident flash state when prop changes
  useEffect(() => {
    setIncidentFlash(hasActiveIncident);
  }, [hasActiveIncident]);

  // Canvas visual stream simulation (reliable offline-safe realistic CCTV feed)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrame: number;
    let step = 0;

    // Simulated subjects / vehicles
    const objects = Array.from({ length: Math.min(crowd > 0 ? 8 : 4, 12) }, (_, i) => ({
      x: 30 + ((i * 45) % 240),
      y: 40 + ((i * 25) % 110),
      vx: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.2),
      vy: ((i % 3) - 1) * 0.2,
      w: sampleType === "traffic" ? 28 : 12,
      h: sampleType === "traffic" ? 16 : 24,
      isFlagged: (sampleType === "staged_incident" || hasActiveIncident) && i === 1,
    }));

    const render = () => {
      if (!isPlaying || status === "offline") return;
      step++;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background road/square pattern
      ctx.fillStyle = "#111822";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Perspective street grid
      ctx.strokeStyle = "rgba(45, 60, 80, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.3, 0);
      ctx.lineTo(0, canvas.height);
      ctx.moveTo(canvas.width * 0.7, 0);
      ctx.lineTo(canvas.width, canvas.height);
      ctx.moveTo(0, canvas.height * 0.55);
      ctx.lineTo(canvas.width, canvas.height * 0.55);
      ctx.stroke();

      // Scanlines effect
      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      for (let y = 0; y < canvas.height; y += 4) {
        ctx.fillRect(0, y, canvas.width, 1.5);
      }

      // Render moving entities
      objects.forEach((obj, idx) => {
        obj.x += obj.vx;
        obj.y += obj.vy;

        if (obj.x > canvas.width - 20) obj.vx = -Math.abs(obj.vx);
        if (obj.x < 10) obj.vx = Math.abs(obj.vx);
        if (obj.y > canvas.height - 20) obj.vy = -Math.abs(obj.vy);
        if (obj.y < 30) obj.vy = Math.abs(obj.vy);

        // Subject box
        if (sampleType === "traffic") {
          ctx.fillStyle = idx % 2 === 0 ? "#3b5375" : "#4f6585";
          ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        } else {
          ctx.fillStyle = "#5a718f";
          ctx.beginPath();
          ctx.arc(obj.x + obj.w / 2, obj.y + 6, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(obj.x + 2, obj.y + 10, obj.w - 4, obj.h - 10);
        }

        // Bounding box for detection
        if (obj.isFlagged && (hasActiveIncident || sampleType === "staged_incident")) {
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(obj.x - 4, obj.y - 4, obj.w + 8, obj.h + 8);

          // AI Flag label
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
          ctx.fillRect(obj.x - 4, obj.y - 18, 120, 14);
          ctx.fillStyle = "#ffffff";
          ctx.font = "8px monospace";
          ctx.fillText(
            sampleType === "staged_incident" ? "DEMO: WEAPON FLAGGED" : "AI DETECT [REVIEW]",
            obj.x - 2,
            obj.y - 8,
          );
        } else if (idx === 0) {
          // Normal tracking box
          ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
          ctx.lineWidth = 1;
          ctx.strokeRect(obj.x - 2, obj.y - 2, obj.w + 4, obj.h + 4);
        }
      });

      // Camera lens vignette
      const gradient = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        canvas.height * 0.4,
        canvas.width / 2,
        canvas.height / 2,
        canvas.height * 0.8,
      );
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      animFrame = requestAnimationFrame(render);
    };

    if (status !== "offline" && isPlaying) {
      render();
    }

    return () => cancelAnimationFrame(animFrame);
  }, [isPlaying, status, sampleType, hasActiveIncident, crowd]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-all ${
        hasActiveIncident
          ? "border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.25)] ring-1 ring-red-500/50"
          : "border-border hover:border-border/80"
      }`}
    >
      {/* CCTV Screen Container */}
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {status === "offline" ? (
          /* Offline / Signal Lost State */
          <div className="relative grid size-full place-items-center bg-[#0d1015]">
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  "radial-gradient(#ffffff 1px, transparent 1px), radial-gradient(#ffffff 1px, #0d1015 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            <div className="z-10 text-center space-y-1">
              <Camera className="mx-auto size-7 text-red-500/70" />
              <p className="font-mono text-xs uppercase tracking-widest text-red-400 font-semibold">
                SIGNAL LOST
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                FEED UNAVAILABLE · MIDC HINGNA GATE
              </p>
            </div>
          </div>
        ) : (
          /* Active Canvas Feed */
          <>
            <canvas ref={canvasRef} width={360} height={202} className="size-full object-cover" />

            {/* Staged Incident Indicator Banner */}
            {sampleType === "staged_incident" && (
              <div className="absolute top-2 left-2 z-20 rounded bg-red-600/90 px-1.5 py-0.5 text-[9px] font-bold font-mono tracking-wider text-white shadow">
                STAGED EVENT SIMULATION
              </div>
            )}
          </>
        )}

        {/* Top CCTV Overlay Metadata */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-2 text-[10px] font-mono text-white/90 drop-shadow">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block size-2 rounded-full ${
                status === "online"
                  ? "bg-emerald-500 animate-pulse"
                  : status === "degraded"
                    ? "bg-amber-500"
                    : "bg-red-500"
              }`}
            />
            <span className="font-bold">{id}</span>
            <span className="opacity-75 hidden sm:inline">[{area.toUpperCase()}]</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="bg-black/60 px-1.5 py-0.5 rounded text-[9px]">{currentTimeStr}</span>
          </div>
        </div>

        {/* Active Incident Warning Ribbon */}
        {hasActiveIncident && (
          <div className="absolute inset-x-0 bottom-8 z-20 flex items-center justify-between bg-red-600/90 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
            <div className="flex items-center gap-1.5 truncate">
              <AlertTriangle className="size-3.5 shrink-0 animate-bounce" />
              <span className="font-bold uppercase tracking-wider">
                {activeIncidentType || "AI DETECTION ALERT"}
              </span>
              <span className="text-[10px] opacity-90 hidden sm:inline">
                — Human Review Required
              </span>
            </div>
            <span className="font-mono text-[9px] bg-black/40 px-1.5 py-0.5 rounded">DEMO</span>
          </div>
        )}

        {/* Bottom Playback Controls (visible on hover) */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 opacity-90 transition-opacity">
          <div className="flex items-center gap-1">
            {status !== "offline" && (
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                className="grid size-6 place-items-center rounded bg-black/60 text-white hover:bg-black/90"
                title={isPlaying ? "Pause Feed" : "Play Feed"}
              >
                {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="grid size-6 place-items-center rounded bg-black/60 text-white hover:bg-black/90"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
            </button>

            {sampleType === "staged_incident" && (
              <button
                type="button"
                onClick={() => {
                  setIncidentFlash(true);
                  onTriggerDetection?.("weapon");
                }}
                className="flex items-center gap-1 rounded bg-red-700/80 px-1.5 py-0.5 text-[10px] text-white hover:bg-red-700"
                title="Replay Staged Incident Detection"
              >
                <RotateCcw className="size-2.5" /> Replay
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-white/75 bg-black/50 px-1 rounded">
              {sampleType.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="grid size-6 place-items-center rounded bg-black/60 text-white hover:bg-black/90"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize className="size-3" /> : <Maximize className="size-3" />}
            </button>
          </div>
        </div>
      </div>

      {/* Camera Info Card Footer */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold">{label}</p>
              <p className="text-[11px] text-muted-foreground">
                {area} · Uptime {uptime}%
              </p>
            </div>
            <Badge
              variant={
                status === "online"
                  ? "secondary"
                  : status === "degraded"
                    ? "outline"
                    : "destructive"
              }
              className="text-[10px]"
            >
              {status}
            </Badge>
          </div>

          {/* Module Tags */}
          <div className="mt-2 flex flex-wrap gap-1">
            {modules.map((m) => (
              <span
                key={m}
                className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground"
              >
                {m}
              </span>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Crowd Density:</span>
            <span className="font-mono tabular-nums font-medium text-foreground">
              {crowd} subjects
            </span>
          </div>
        </div>

        {/* Demo AI Detection Action Trigger */}
        <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-1.5">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs flex-1 gap-1"
            onClick={onViewDetails}
          >
            <Radio className="size-3" /> Details
          </Button>

          {onTriggerDetection && (
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-xs flex-1 gap-1 border border-primary/20 text-primary"
              onClick={() =>
                onTriggerDetection(sampleType === "staged_incident" ? "weapon" : "violence")
              }
              title="Trigger Modular AI Detection Demo"
            >
              <Zap className="size-3" /> AI Flag
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
