import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Camera,
  Cpu,
  FileText,
  Home,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Radio,
  Route as RouteIcon,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  Siren,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { canAccessRole, clearSession, ROLE_META, useSession } from "@/lib/nagraksha/session";
import type { UserRole } from "@/lib/nagraksha/types";

const ICONS = {
  Home,
  MapPin,
  RouteIcon,
  Siren,
  FileText,
  Shield,
  Users,
  Camera,
  Cpu,
  Settings,
  BarChart3,
  Radio,
  ScrollText,
  Activity,
  AlertTriangle,
  ShieldAlert,
} as const;

type NavItem = { to: string; label: string; icon: keyof typeof ICONS };

const NAV: Record<UserRole, NavItem[]> = {
  citizen: [
    { to: "/citizen", label: "Dashboard", icon: "Home" },
    { to: "/citizen/heatmap", label: "Crime Heatmap", icon: "MapPin" },
    { to: "/citizen/safe-route", label: "Safe Route", icon: "RouteIcon" },
    { to: "/citizen/women-safety", label: "Women Safety", icon: "ShieldAlert" },
    { to: "/citizen/report", label: "Report Activity", icon: "FileText" },
    { to: "/citizen/assistant", label: "Safety Assistant", icon: "Activity" },
  ],
  police: [
    { to: "/police", label: "Command Dashboard", icon: "Home" },
    { to: "/police/incidents", label: "Incident Queue", icon: "AlertTriangle" },
    { to: "/police/cameras", label: "AI Camera Grid", icon: "Camera" },
    { to: "/police/analytics", label: "Crime Analytics", icon: "BarChart3" },
  ],
  "control-room": [{ to: "/control-room", label: "City Command", icon: "Radio" }],
  admin: [
    { to: "/admin", label: "System Overview", icon: "Home" },
    { to: "/admin/users", label: "Users & Roles", icon: "Users" },
    { to: "/admin/infrastructure", label: "Stations & Cameras", icon: "Camera" },
    { to: "/admin/models", label: "AI Models", icon: "Cpu" },
    { to: "/admin/logs", label: "Audit Logs", icon: "ScrollText" },
  ],
};

function useTheme() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const stored = window.localStorage.getItem("nagraksha.theme");
    const isDark = stored ? stored === "dark" : true;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = () => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem("nagraksha.theme", next ? "dark" : "light");
      return next;
    });
  };
  return { dark, toggle };
}

export function AppShell({
  role,
  title,
  subtitle,
  children,
  headerAction,
}: {
  role: UserRole;
  title: string;
  subtitle?: string | undefined;
  children: ReactNode;
  headerAction?: ReactNode | undefined;
}) {
  const { session, ready } = useSession();
  const navigate = useNavigate();
  const { dark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (ready && !session) navigate({ to: "/login", replace: true });
  }, [ready, session, navigate]);

  useEffect(() => setOpen(false), [pathname]);

  const items = NAV[role];
  const meta = ROLE_META[role];

  // Role authorization verification
  const isAuthorized = session ? canAccessRole(session.role, role) : false;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:static lg:translate-x-0 border-r border-sidebar-border",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-2.5 border-b border-sidebar-border px-4 py-4">
          <span className="grid size-9 place-items-center rounded-md gradient-brand ring-1 ring-sidebar-border">
            <Shield className="size-4.5 text-sidebar-accent-foreground" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-display text-sm font-bold tracking-tight">NAGRAKSHA</p>
            <p className="truncate text-[10px] uppercase tracking-widest opacity-60">
              {meta.badge}
            </p>
          </div>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "opacity-75 hover:bg-sidebar-accent/60 hover:opacity-100",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Authenticated Profile Section */}
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-md bg-sidebar-accent/50 p-3">
            <div className="flex items-center justify-between">
              <p className="truncate text-sm font-semibold">{session?.name ?? "—"}</p>
              {session && (
                <span className="inline-block size-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" />
              )}
            </div>
            <p className="truncate text-[11px] opacity-75 mt-0.5">
              {session ? ROLE_META[session.role].label : meta.label}
            </p>
            <p className="truncate text-[10px] opacity-50 font-mono mt-0.5">
              {session?.email ?? ""}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2.5 h-8 w-full justify-start gap-2 px-2 text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => {
                clearSession();
                navigate({ to: "/login", replace: true });
              }}
            >
              <LogOut className="size-3.5" /> Sign out
            </Button>
          </div>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur lg:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold sm:text-lg">{title}</h1>
              {session && (
                <Badge variant="outline" className="hidden sm:inline-flex text-[11px] font-normal">
                  {session.name}
                </Badge>
              )}
            </div>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2">
            {headerAction}

            {/* Alert audio toggle */}
            <Button
              variant="outline"
              size="icon"
              className="size-9"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute alert audio" : "Enable alert audio chime"}
              aria-label="Toggle alert chime"
            >
              {soundEnabled ? (
                <Volume2 className="size-4 text-primary" />
              ) : (
                <VolumeX className="size-4 text-muted-foreground" />
              )}
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="icon"
              className="size-9"
              onClick={toggle}
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          {!isAuthorized && ready && session ? (
            /* Unauthorized Permission Denied Screen */
            <div className="mx-auto my-12 max-w-lg rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
                <Lock className="size-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold">Restricted Operational Section</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Your authenticated account (
                <span className="font-semibold text-foreground">{session.name}</span>,{" "}
                {ROLE_META[session.role].label}) does not have clearance to access this department.
                Nagpur Police operational command tools are strictly restricted by role.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Button
                  onClick={() => navigate({ to: ROLE_META[session.role].home })}
                  className="gap-2"
                >
                  Return to {ROLE_META[session.role].label} Dashboard
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    clearSession();
                    navigate({ to: "/login" });
                  }}
                >
                  Switch User
                </Button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="border-t border-border px-4 py-3 text-[11px] text-muted-foreground lg:px-6">
          NAGRAKSHA Nagpur Police Surveillance Platform · Advisory Decision Support System · AI
          outputs flag suspicious activity for mandatory officer verification.
        </footer>
      </div>
    </div>
  );
}
