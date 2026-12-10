import { useEffect, useState } from "react";
import type { UserRole } from "./types";

const KEY = "nagraksha.session";

export interface Session {
  name: string;
  role: UserRole;
  email: string;
  token?: string | undefined;
  area?: string | undefined;
}

export const ROLE_META: Record<UserRole, { label: string; home: string; badge: string }> = {
  citizen: { label: "Citizen", home: "/citizen", badge: "Public User" },
  police: { label: "Police Officer", home: "/police", badge: "Field Command" },
  "control-room": { label: "Control Room", home: "/control-room", badge: "City Command" },
  admin: { label: "Administrator", home: "/admin", badge: "System Owner" },
};

export const DEMO_CREDENTIALS: Record<
  UserRole,
  { name: string; email: string; pass: string; label: string }
> = {
  admin: {
    name: "System Administrator",
    email: "admin@nagraksha.in",
    pass: "Admin@1234",
    label: "Administrator",
  },
  "control-room": {
    name: "Op. Meera Tambe",
    email: "ccr@nagpurpolice.gov.in",
    pass: "Control@1234",
    label: "Control Room Operator",
  },
  police: {
    name: "Insp. Vikram Deshmukh",
    email: "vikram@nagpurpolice.gov.in",
    pass: "Police@1234",
    label: "Police Officer",
  },
  citizen: {
    name: "Ananya Kulkarni",
    email: "citizen@nagraksha.in",
    pass: "Citizen@1234",
    label: "Citizen Resident",
  },
};

export const DEMO_USERS: Record<UserRole, Session> = {
  citizen: { name: "Ananya Kulkarni", role: "citizen", email: "citizen@nagraksha.in" },
  police: { name: "Insp. Vikram Deshmukh", role: "police", email: "vikram@nagpurpolice.gov.in" },
  "control-room": {
    name: "Op. Meera Tambe",
    role: "control-room",
    email: "ccr@nagpurpolice.gov.in",
  },
  admin: { name: "System Administrator", role: "admin", email: "admin@nagraksha.in" },
};

export function canAccessRole(currentRole: UserRole | undefined, targetRole: UserRole): boolean {
  if (!currentRole) return false;
  if (currentRole === "admin") return true;
  if (currentRole === targetRole) return true;
  if (currentRole === "control-room" && (targetRole === "police" || targetRole === "citizen"))
    return true;
  return false;
}

export function saveSession(session: Session) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("nagraksha-session"));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("nagraksha-session"));
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSession(readSession());
    sync();
    setReady(true);
    window.addEventListener("nagraksha-session", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("nagraksha-session", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { session, ready };
}
