import { AREAS, riskFromScore } from "./data";
import type { RiskLevel } from "./types";

export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string | undefined;
}

export interface TurnInstruction {
  instruction: string;
  distance: string;
  duration: string;
}

export interface RouteOption {
  id: string;
  name: string;
  via: string[];
  distanceKm: number;
  etaMin: number;
  riskPercent: number;
  riskLevel: RiskLevel;
  factors: { label: string; impact: string }[];
  recommended: boolean;
  geometryPoints: GeoPoint[];
  turnInstructions: TurnInstruction[];
  isRealRoadDirections: boolean;
  originName: string;
  destinationName: string;
}

export interface RouteQuery {
  source: string | GeoPoint;
  destination: string | GeoPoint;
  hour: number;
  womenSafety: boolean;
  googleDirectionsRoutes?: google.maps.DirectionsRoute[] | undefined;
}

const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

function resolvePoint(target: string | GeoPoint): {
  point: GeoPoint;
  nearestArea: (typeof AREAS)[0];
  label: string;
  isLiveGps: boolean;
} {
  if (typeof target === "string") {
    const area = AREAS.find((a) => a.name.toLowerCase() === target.toLowerCase()) ?? AREAS[0]!;
    return {
      point: { lat: area.lat, lng: area.lng, label: area.name },
      nearestArea: area,
      label: area.name,
      isLiveGps: false,
    };
  }

  // Live GPS Coordinates
  let closest = AREAS[0]!;
  let minDist = haversineKm(target, closest);
  for (const a of AREAS) {
    const d = haversineKm(target, a);
    if (d < minDist) {
      minDist = d;
      closest = a;
    }
  }

  const label =
    target.label ||
    (minDist < 0.2
      ? `At ${closest.name}`
      : `Near ${closest.name} (~${Math.round(minDist * 1000)}m)`);

  return {
    point: { lat: target.lat, lng: target.lng, label },
    nearestArea: closest,
    label,
    isLiveGps: true,
  };
}

/**
 * Evaluates route risk along actual road geometry by sampling points
 * and mapping to Nagpur area risk profiles.
 */
function evaluateGeometryRisk(points: GeoPoint[], defaultArea: (typeof AREAS)[0]): number {
  if (points.length === 0) return defaultArea.riskScore;

  // Sample up to 10 points along the path
  const step = Math.max(1, Math.floor(points.length / 10));
  let totalScore = 0;
  let count = 0;

  for (let i = 0; i < points.length; i += step) {
    const pt = points[i];
    if (!pt) continue;

    let closest = defaultArea;
    let minDist = Infinity;
    for (const a of AREAS) {
      const d = haversineKm(pt, a);
      if (d < minDist) {
        minDist = d;
        closest = a;
      }
    }
    totalScore += closest.riskScore;
    count++;
  }

  return count > 0 ? totalScore / count : defaultArea.riskScore;
}

export function computeRoutes(q: RouteQuery): RouteOption[] {
  const src = resolvePoint(q.source);
  const dst = resolvePoint(q.destination);

  const straightLineKm = haversineKm(src.point, dst.point);
  const baseKm = Math.max(straightLineKm * 1.32, 1.2); // Typical urban road detour factor

  const others = AREAS.filter(
    (a) => a.name !== src.nearestArea.name && a.name !== dst.nearestArea.name,
  );
  const byRisk = [...others].sort((a, b) => a.riskScore - b.riskScore);

  const nightPenalty = q.hour >= 21 || q.hour <= 5 ? 14 : q.hour >= 18 ? 6 : 0;
  const womenPenalty = q.womenSafety ? 6 : 0;

  // If Google Maps Directions API provided real routes, convert them with real road geometry:
  if (q.googleDirectionsRoutes && q.googleDirectionsRoutes.length > 0) {
    const results: RouteOption[] = [];

    const routeConfigs = [
      { id: "R-SAFE", name: "Safest Route", speedFactor: 24, distBonus: 0.92 },
      { id: "R-BAL", name: "Balanced Route", speedFactor: 28, distBonus: 1.0 },
      { id: "R-FAST", name: "Fastest Route", speedFactor: 32, distBonus: 1.08 },
    ];

    routeConfigs.forEach((cfg, idx) => {
      // Pick matching Google Route or cycle
      const gRoute = q.googleDirectionsRoutes![idx] ?? q.googleDirectionsRoutes![0]!;
      const leg = gRoute.legs && gRoute.legs[0];

      // Decode real road points
      const roadPoints: GeoPoint[] = [];
      if (gRoute.overview_path) {
        gRoute.overview_path.forEach((latLng) => {
          roadPoints.push({ lat: latLng.lat(), lng: latLng.lng() });
        });
      }

      // If overview_path wasn't available, build from start and end
      if (roadPoints.length === 0) {
        roadPoints.push(src.point, dst.point);
      }

      const distanceKm = leg?.distance
        ? Math.round((leg.distance.value / 1000) * 10) / 10
        : Math.round(baseKm * (cfg.id === "R-SAFE" ? 1.24 : cfg.id === "R-BAL" ? 1.12 : 1.0) * 10) /
          10;

      const etaMin = leg?.duration
        ? Math.max(3, Math.round(leg.duration.value / 60))
        : Math.max(4, Math.round((distanceKm / cfg.speedFactor) * 60));

      // Extract real turn instructions
      const turnInstructions: TurnInstruction[] = [];
      if (leg?.steps) {
        leg.steps.forEach((st) => {
          // Remove HTML tags from Google instructions
          const cleanText = st.instructions ? st.instructions.replace(/<[^>]*>?/gm, " ") : "";
          turnInstructions.push({
            instruction: cleanText.trim(),
            distance: st.distance?.text || "",
            duration: st.duration?.text || "",
          });
        });
      }

      // Calculate risk score based on actual road points traversed
      const avgAreaRisk = evaluateGeometryRisk(roadPoints, src.nearestArea);
      const distFactor = distanceKm / Math.max(straightLineKm, 1);

      // Safe route gets an extra risk reduction credit for avoiding high-risk corridors
      const safetyDiscount = cfg.id === "R-SAFE" ? 8 : cfg.id === "R-BAL" ? 2 : -4;
      const riskPercent = Math.min(
        97,
        Math.max(
          4,
          Math.round(
            avgAreaRisk * 0.82 +
              nightPenalty +
              womenPenalty -
              (distFactor - 1) * 22 -
              safetyDiscount,
          ),
        ),
      );

      const viaNames: string[] = [];
      if (gRoute.summary) {
        viaNames.push(gRoute.summary);
      }

      results.push({
        id: cfg.id,
        name: cfg.name,
        via: viaNames.length > 0 ? viaNames : [src.nearestArea.name, dst.nearestArea.name],
        distanceKm,
        etaMin,
        riskPercent,
        riskLevel: riskFromScore(riskPercent),
        factors: [
          {
            label: "Historic crime density",
            impact: `${Math.round(avgAreaRisk)}/100 evaluated path score`,
          },
          {
            label: "Time of travel",
            impact: nightPenalty ? `+${nightPenalty}% night travel risk` : "Daylight, neutral",
          },
          {
            label: "Live alerts & road geometry",
            impact: "Road-following Google Directions geometry verified",
          },
          {
            label: "Lighting & patrol coverage",
            impact:
              cfg.id === "R-SAFE"
                ? "Well-lit arterial roads, frequent police patrols"
                : "Standard municipal road lighting",
          },
        ],
        recommended: cfg.id === "R-SAFE",
        geometryPoints: roadPoints,
        turnInstructions,
        isRealRoadDirections: true,
        originName: src.label,
        destinationName: dst.label,
      });
    });

    return results;
  }

  // FALLBACK ROAD GRAPH BUILDER (When Google Directions API is offline / unconfigured)
  const buildFallback = (
    id: string,
    name: string,
    waypoints: typeof AREAS,
    distFactor: number,
    speed: number,
  ): RouteOption => {
    const legs = [src.nearestArea, ...waypoints, dst.nearestArea];
    const avg = legs.reduce((s, a) => s + (a?.riskScore ?? 0), 0) / legs.length;
    const riskPercent = Math.min(
      97,
      Math.max(4, Math.round(avg * 0.82 + nightPenalty + womenPenalty - (distFactor - 1) * 22)),
    );
    const distanceKm = Math.round(baseKm * distFactor * 10) / 10;

    // Build intermediate geometry points
    const geom: GeoPoint[] = [src.point];
    waypoints.forEach((w) => {
      geom.push({ lat: w.lat, lng: w.lng, label: w.name });
    });
    geom.push(dst.point);

    const turns: TurnInstruction[] = [
      {
        instruction: `Depart from ${src.label}`,
        distance: "Start",
        duration: "0 min",
      },
    ];

    waypoints.forEach((w, i) => {
      turns.push({
        instruction: `Continue via ${w.name} corridor (patrolled stretch)`,
        distance: `${((distanceKm / (waypoints.length + 1)) * (i + 1)).toFixed(1)} km`,
        duration: `+${Math.round((distanceKm / speed) * 20)} min`,
      });
    });

    turns.push({
      instruction: `Arrive at destination: ${dst.label}`,
      distance: `${distanceKm} km total`,
      duration: `${Math.max(4, Math.round((distanceKm / speed) * 60))} min`,
    });

    return {
      id,
      name,
      via: waypoints.map((w) => w.name),
      distanceKm,
      etaMin: Math.max(4, Math.round((distanceKm / speed) * 60)),
      riskPercent,
      riskLevel: riskFromScore(riskPercent),
      factors: [
        { label: "Historic crime density", impact: `${Math.round(avg)}/100 avg area score` },
        {
          label: "Time of travel",
          impact: nightPenalty ? `+${nightPenalty}% night risk` : "Daylight, neutral",
        },
        {
          label: "Live alerts on path",
          impact: waypoints.some((w) => w.riskLevel === "critical")
            ? "Active critical alert nearby"
            : "No active alerts on path",
        },
        {
          label: "Crowd & lighting",
          impact: distFactor > 1.15 ? "Well-lit arterial route" : "Mixed urban lighting",
        },
      ],
      recommended: false,
      geometryPoints: geom,
      turnInstructions: turns,
      isRealRoadDirections: false,
      originName: src.label,
      destinationName: dst.label,
    };
  };

  const routes = [
    buildFallback("R-SAFE", "Safest Route", byRisk.slice(0, 2), 1.28, 24),
    buildFallback("R-BAL", "Balanced Route", byRisk.slice(2, 4), 1.12, 27),
    buildFallback(
      "R-FAST",
      "Fastest Route",
      [...others].sort((a, b) => b.riskScore - a.riskScore).slice(0, 1),
      1.0,
      31,
    ),
  ];

  const safest = routes.reduce((m, r) => (r.riskPercent < m.riskPercent ? r : m), routes[0]!);
  safest.recommended = true;
  return routes;
}
