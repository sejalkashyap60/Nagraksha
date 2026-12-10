import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/lib/nagraksha/types";

const RISK_STYLES: Record<RiskLevel, string> = {
  low: "bg-risk-low/15 text-risk-low border-risk-low/30",
  medium: "bg-risk-medium/15 text-risk-medium border-risk-medium/30",
  high: "bg-risk-high/15 text-risk-high border-risk-high/30",
  critical: "bg-risk-critical/15 text-risk-critical border-risk-critical/35",
};

export const RISK_DOT: Record<RiskLevel, string> = {
  low: "bg-risk-low",
  medium: "bg-risk-medium",
  high: "bg-risk-high",
  critical: "bg-risk-critical",
};

export function RiskBadge({ level, label }: { level: RiskLevel; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        RISK_STYLES[level],
      )}
    >
      <span className={cn("size-1.5 rounded-full", RISK_DOT[level])} />
      {label ?? level}
    </span>
  );
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  tone = "default",
  hint,
}: {
  label: string;
  value: string | number;
  delta?: string;
  icon?: ReactNode;
  tone?: "default" | "alert" | "good";
  hint?: string;
}) {
  return (
    <div className="card-elevated rise-in relative overflow-hidden p-4">
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-0.5",
          tone === "alert" ? "bg-risk-critical" : tone === "good" ? "bg-risk-low" : "bg-primary",
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-display mt-2 text-2xl font-semibold tabular-nums">{value}</p>
          {delta && (
            <p
              className={cn(
                "mt-1 text-xs font-medium",
                tone === "alert"
                  ? "text-risk-critical"
                  : tone === "good"
                    ? "text-risk-low"
                    : "text-muted-foreground",
              )}
            >
              {delta}
            </p>
          )}
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {icon && (
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-md",
              tone === "alert"
                ? "bg-risk-critical/12 text-risk-critical"
                : "bg-primary/10 text-primary",
            )}
          >
            {icon}
          </span>
        )}
      </div>
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section className={cn("card-elevated flex flex-col overflow-hidden", className)}>
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className={cn("flex-1 p-4", contentClassName)}>{children}</div>
    </section>
  );
}

export function ModuleTag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
      {children}
    </span>
  );
}
