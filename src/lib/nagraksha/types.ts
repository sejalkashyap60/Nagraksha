export type RiskLevel = "low" | "medium" | "high" | "critical";
export type UserRole = "citizen" | "police" | "control-room" | "admin";

export interface Area {
  id: string;
  name: string;
  zone: string;
  lat: number;
  lng: number;
  riskScore: number;
  riskLevel: RiskLevel;
  population: number;
  dominantCrime: string;
  patrolUnits: number;
  cameras: number;
}

export interface Incident {
  id: string;
  type: string;
  area: string;
  detectedBy: "CCTV AI" | "Citizen Report" | "SOS" | "Patrol";
  confidence: number;
  severity: RiskLevel;
  status: "new" | "dispatched" | "in-progress" | "resolved";
  time: string;
  camera?: string;
  summary: string;
}

export interface Camera {
  id: string;
  label: string;
  area: string;
  status: "online" | "offline" | "degraded";
  modules: string[];
  crowd: number;
  uptime: number;
}

export interface SosRequest {
  id: string;
  citizen: string;
  area: string;
  time: string;
  status: "pending" | "acknowledged" | "resolved";
  mode: "general" | "women-safety";
  coords: [number, number];
}

export interface CitizenReport {
  id: string;
  title: string;
  area: string;
  media: "image" | "video" | "none";
  status: "submitted" | "verified" | "resolved";
  time: string;
  description: string;
}

export interface PatrolUnit {
  id: string;
  callSign: string;
  area: string;
  officers: number;
  status: "available" | "en-route" | "on-scene";
}

export interface PatrolRecommendation {
  area: string;
  units: number;
  slot: string;
  reason: string;
  risk: RiskLevel;
}

export interface PoliceStation {
  id: string;
  name: string;
  area: string;
  phone: string;
  distanceKm: number;
  officers: number;
}

export interface AlertItem {
  id: string;
  title: string;
  area: string;
  time: string;
  level: RiskLevel;
  source: string;
}
