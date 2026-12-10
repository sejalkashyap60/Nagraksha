import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import {
  Cpu,
  Lock,
  Radio,
  Shield,
  ShieldAlert,
  UserCheck,
  UserPlus,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { DEMO_CREDENTIALS, ROLE_META } from "@/lib/nagraksha/session";
import { nagrakshaApi } from "@/lib/nagraksha/api-client";
import type { UserRole } from "@/lib/nagraksha/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In / Register — NAGRAKSHA Nagpur Command Platform" },
      {
        name: "description",
        content:
          "Role-based authenticated sign-in and citizen registration for Nagpur Police surveillance and incident platform.",
      },
      { property: "og:title", content: "Sign In — NAGRAKSHA Nagpur Platform" },
      {
        property: "og:description",
        content:
          "Four distinct authenticated roles: Administrator, Control Room Operator, Police Officer, and Citizen.",
      },
    ],
  }),
  component: LoginPage,
});

const ROLE_CARDS: { role: UserRole; icon: typeof Shield }[] = [
  { role: "citizen", icon: Shield },
  { role: "police", icon: ShieldAlert },
  { role: "control-room", icon: Radio },
  { role: "admin", icon: Cpu },
];

function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [selectedRole, setSelectedRole] = useState<UserRole>("citizen");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  // Login form
  const loginForm = useForm<{ email: string; pass: string }>({
    defaultValues: {
      email: DEMO_CREDENTIALS.citizen.email,
      pass: DEMO_CREDENTIALS.citizen.pass,
    },
  });

  // Citizen registration form
  const regForm = useForm<{
    fullName: string;
    regEmail: string;
    regPassword: string;
    confirmPassword: string;
  }>({
    defaultValues: {
      fullName: "",
      regEmail: "",
      regPassword: "",
      confirmPassword: "",
    },
  });

  const onSelectRole = (r: UserRole) => {
    setSelectedRole(r);
    loginForm.setValue("email", DEMO_CREDENTIALS[r].email);
    loginForm.setValue("pass", DEMO_CREDENTIALS[r].pass);
    setErrorMsg(null);
  };

  const handleLoginSubmit = async (values: { email: string; pass: string }) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await nagrakshaApi.login(values.email, values.pass);
      toast.success(`Welcome, ${res.user.name}`, {
        description: `Authenticated as ${ROLE_META[res.user.role].label}. Directing to dashboard...`,
      });
      // Redirect to role home
      navigate({ to: ROLE_META[res.user.role].home });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Authentication failed. Check your credentials.";
      setErrorMsg(msg);
      toast.error("Sign-in failed", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (values: {
    fullName: string;
    regEmail: string;
    regPassword: string;
    confirmPassword: string;
  }) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    // Frontend validations
    const trimmedName = values.fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg("Full name must be at least 2 characters.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(values.regEmail.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (
      values.regPassword.length < 8 ||
      !/\d/.test(values.regPassword) ||
      !/[a-zA-Z]/.test(values.regPassword)
    ) {
      setErrorMsg("Password must be at least 8 characters and contain both letters and numbers.");
      return;
    }
    if (values.regPassword !== values.confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await nagrakshaApi.register(
        trimmedName,
        values.regEmail.trim(),
        values.regPassword,
        values.confirmPassword,
      );
      setSuccessMsg(`Account created for ${res.user.name}! Redirecting to Citizen Dashboard...`);
      toast.success(`Registration successful!`, {
        description: `Welcome to NAGRAKSHA, ${res.user.name}.`,
      });
      setTimeout(() => {
        navigate({ to: "/citizen" });
      }, 800);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed. Please check inputs.";
      setErrorMsg(msg);
      toast.error("Registration error", { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand Sidebar */}
      <div className="relative hidden flex-col justify-between gradient-brand p-10 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-md bg-white/15">
            <Shield className="size-4.5" />
          </span>
          <span className="text-display text-sm font-bold tracking-tight">NAGRAKSHA</span>
        </Link>
        <div>
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider uppercase text-white/90">
            Nagpur Police Command & Safety Platform
          </span>
          <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight">
            Integrated surveillance, AI detection, and incident management.
          </h2>
          <p className="mt-4 max-w-md text-sm text-white/75 leading-relaxed">
            Multi-role authentication engine. Citizens access emergency SOS and report suspicious
            activity; Police Officers triage AI detections and manage patrol response; Control Room
            operators monitor city-wide cameras; Administrators govern users, AI models, and audit
            logs.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs text-white/80">
            <span className="rounded bg-black/20 px-2.5 py-1">Role-Based Access Control</span>
            <span className="rounded bg-black/20 px-2.5 py-1">PBKDF2 Password Hashing</span>
            <span className="rounded bg-black/20 px-2.5 py-1">Session Token Validation</span>
          </div>
        </div>
        <p className="text-xs text-white/50">
          Advisory platform — AI outputs assist human decisions and require officer verification.
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {mode === "login" ? "Sign in to NAGRAKSHA" : "Citizen Registration"}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {mode === "login"
                  ? "Select your operational role or enter official credentials."
                  : "Create a verified public resident account for safety tools & reporting."}
              </p>
            </div>
            <div className="flex rounded-md border border-border p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  mode === "login"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  mode === "register"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Register
              </button>
            </div>
          </div>

          {errorMsg && (
            <Alert variant="destructive" className="py-2.5 text-xs">
              <AlertCircle className="size-4" />
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          )}

          {successMsg && (
            <Alert className="border-green-500/30 bg-green-500/10 text-green-400 py-2.5 text-xs">
              <CheckCircle2 className="size-4 text-green-500" />
              <AlertDescription>{successMsg}</AlertDescription>
            </Alert>
          )}

          {mode === "login" ? (
            <>
              {/* Role selector buttons */}
              <div>
                <Label className="text-xs text-muted-foreground">Select Authenticated Role</Label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {ROLE_CARDS.map(({ role: r, icon: Icon }) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onSelectRole(r)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-all",
                        selectedRole === r
                          ? "border-primary bg-primary/10 shadow-sm"
                          : "border-border hover:bg-secondary/70",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <Icon
                          className={cn(
                            "size-4",
                            selectedRole === r ? "text-primary" : "text-muted-foreground",
                          )}
                        />
                        {selectedRole === r && (
                          <span className="size-1.5 rounded-full bg-primary" />
                        )}
                      </div>
                      <p className="mt-2 text-xs font-semibold">{ROLE_META[r].label}</p>
                      <p className="text-[10px] text-muted-foreground">{ROLE_META[r].badge}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Login form */}
              <form className="space-y-3.5" onSubmit={loginForm.handleSubmit(handleLoginSubmit)}>
                <div className="space-y-1">
                  <Label htmlFor="email" className="text-xs">
                    {selectedRole === "citizen" ? "Registered Email" : "Official Police/HQ Email"}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="officer@nagpurpolice.gov.in"
                    {...loginForm.register("email", { required: true })}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="pass" className="text-xs">
                      Password
                    </Label>
                    <span className="text-[11px] text-muted-foreground">Encrypted session</span>
                  </div>
                  <Input
                    id="pass"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...loginForm.register("pass", { required: true })}
                  />
                </div>

                <Button type="submit" className="w-full" size="default" disabled={loading}>
                  <Lock className="mr-2 size-4" />
                  {loading ? "Authenticating..." : `Sign in as ${ROLE_META[selectedRole].label}`}
                </Button>
              </form>

              {/* Dev Credentials Info */}
              <div className="rounded-md border border-border bg-secondary/40 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <UserCheck className="size-3.5 text-primary" /> Development Demo Credentials:
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">Demo Accounts</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 font-mono text-[11px] text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground">Admin:</span> admin@nagraksha.in
                    <br />
                    <span className="opacity-70">Pass: Admin@1234</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Control:</span>{" "}
                    ccr@nagpurpolice.gov.in
                    <br />
                    <span className="opacity-70">Pass: Control@1234</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Police:</span>{" "}
                    vikram@nagpurpolice.gov.in
                    <br />
                    <span className="opacity-70">Pass: Police@1234</span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">Citizen:</span>{" "}
                    citizen@nagraksha.in
                    <br />
                    <span className="opacity-70">Pass: Citizen@1234</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Citizen Registration Form */
            <form className="space-y-3.5" onSubmit={regForm.handleSubmit(handleRegisterSubmit)}>
              <div className="space-y-1">
                <Label htmlFor="fullName" className="text-xs">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="e.g. Sejal Kashyap"
                  {...regForm.register("fullName", { required: true })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="regEmail" className="text-xs">
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="regEmail"
                  type="email"
                  placeholder="sejal@example.com"
                  {...regForm.register("regEmail", { required: true })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="regPassword" className="text-xs">
                  Password <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="regPassword"
                  type="password"
                  placeholder="Minimum 8 chars, letters & numbers"
                  {...regForm.register("regPassword", { required: true })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="confirmPassword" className="text-xs">
                  Confirm Password <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Re-enter password"
                  {...regForm.register("confirmPassword", { required: true })}
                />
              </div>

              <div className="rounded border border-border bg-secondary/30 p-2 text-[11px] text-muted-foreground">
                Public registration provides verified access to Citizen safety modules. Privileged
                roles (Police, Control Room, Admin) must be provisioned by a Police System
                Administrator.
              </div>

              <Button type="submit" className="w-full" size="default" disabled={loading}>
                <UserPlus className="mr-2 size-4" />
                {loading ? "Creating Account..." : "Register Citizen Account"}
              </Button>
            </form>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
            <Link to="/" className="text-primary hover:underline">
              ← Back to Overview
            </Link>
            <Link to="/architecture" className="hover:underline">
              System Architecture
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
