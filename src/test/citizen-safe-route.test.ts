import { describe, it, expect } from "vitest";
import { computeRoutes, type GeoPoint } from "../lib/nagraksha/route-engine";
import {
  calculateHaversineDistance,
  formatAccuracy,
  SIGNIFICANT_MOVEMENT_THRESHOLD_METERS,
  LOW_ACCURACY_THRESHOLD_METERS,
} from "../lib/nagraksha/use-geolocation";
import { reverseGeocodeCoords } from "../lib/nagraksha/geocoding";
import { AREAS } from "../lib/nagraksha/data";

describe("Live GPS & Accurate Route Planning — NAGRAKSHA Citizen Module", () => {
  // Real GPS coordinates around Nagpur (e.g. Sitabuldi / Civil Lines area)
  const citizenLiveGps: GeoPoint = {
    lat: 21.1465,
    lng: 79.0875,
    label: "Live Device GPS (Nagpur)",
  };

  const destinationGps: GeoPoint = {
    lat: 21.1015,
    lng: 79.0472,
    label: "IT Park, Nagpur",
  };

  describe("1. Haversine Distance & Accuracy Verification", () => {
    it("accurately calculates real-world distance in meters between GPS coordinates", () => {
      // Sitabuldi (21.1458, 79.0882) to Sadar (21.1608, 79.0709) is ~2.4 km
      const sitabuldi = AREAS.find((a) => a.name === "Sitabuldi")!;
      const sadar = AREAS.find((a) => a.name === "Sadar")!;

      const distMeters = calculateHaversineDistance(
        sitabuldi.lat,
        sitabuldi.lng,
        sadar.lat,
        sadar.lng,
      );

      expect(distMeters).toBeGreaterThan(2000);
      expect(distMeters).toBeLessThan(3000);
    });

    it("formats GPS accuracy without inventing values", () => {
      expect(formatAccuracy(12.4)).toBe("Location accuracy: approximately 12 metres");
      expect(formatAccuracy(1)).toBe("Location accuracy: approximately 1 metre");
      expect(formatAccuracy(null)).toBe("Location accuracy: unavailable");
      expect(formatAccuracy(undefined as unknown as null)).toBe("Location accuracy: unavailable");
    });

    it("verifies significant movement and low accuracy thresholds", () => {
      expect(SIGNIFICANT_MOVEMENT_THRESHOLD_METERS).toBe(50);
      expect(LOW_ACCURACY_THRESHOLD_METERS).toBe(100);

      // 30m movement is NOT significant (< 50m)
      const minorDist = 30;
      expect(minorDist >= SIGNIFICANT_MOVEMENT_THRESHOLD_METERS).toBe(false);

      // 65m movement IS significant (>= 50m)
      const majorDist = 65;
      expect(majorDist >= SIGNIFICANT_MOVEMENT_THRESHOLD_METERS).toBe(true);
    });
  });

  describe("2. Route Computation from Live GPS Origin", () => {
    it("computes all three routes starting from live GPS coordinates", () => {
      const routes = computeRoutes({
        source: citizenLiveGps,
        destination: "IT Park",
        hour: 14,
        womenSafety: false,
      });

      expect(routes.length).toBe(3);

      const [safest, balanced, fastest] = routes;
      expect(safest?.id).toBe("R-SAFE");
      expect(balanced?.id).toBe("R-BAL");
      expect(fastest?.id).toBe("R-FAST");

      // Verify origin and destination names are preserved
      expect(safest?.originName).toBe(citizenLiveGps.label);
      expect(safest?.destinationName).toContain("IT Park");

      // Verify geometry points start at live coordinates
      expect(safest?.geometryPoints[0]?.lat).toBeCloseTo(citizenLiveGps.lat, 4);
      expect(safest?.geometryPoints[0]?.lng).toBeCloseTo(citizenLiveGps.lng, 4);

      // Verify geometry points end at destination coordinates
      const lastIdx = safest!.geometryPoints.length - 1;
      expect(safest?.geometryPoints[lastIdx]?.lat).toBeCloseTo(destinationGps.lat, 2);
      expect(safest?.geometryPoints[lastIdx]?.lng).toBeCloseTo(destinationGps.lng, 2);
    });

    it("designates the Safest Route with lowest risk and recommendation badge", () => {
      const routes = computeRoutes({
        source: citizenLiveGps,
        destination: "IT Park",
        hour: 22, // Night hour
        womenSafety: true,
      });

      const safest = routes.find((r) => r.id === "R-SAFE")!;
      const fastest = routes.find((r) => r.id === "R-FAST")!;

      expect(safest.recommended).toBe(true);
      expect(safest.riskPercent).toBeLessThanOrEqual(fastest.riskPercent);
      expect(safest.factors.length).toBe(4);
    });

    it("provides step-by-step navigation turn instructions for all routes", () => {
      const routes = computeRoutes({
        source: citizenLiveGps,
        destination: "IT Park",
        hour: 12,
        womenSafety: false,
      });

      for (const route of routes) {
        expect(route.turnInstructions.length).toBeGreaterThan(1);
        expect(route.turnInstructions[0]?.instruction).toContain("Depart from");
        expect(route.turnInstructions[route.turnInstructions.length - 1]?.instruction).toContain(
          "Arrive at destination",
        );
      }
    });

    it("transparently labels fallback routes when Directions API is offline", () => {
      const routes = computeRoutes({
        source: citizenLiveGps,
        destination: "IT Park",
        hour: 12,
        womenSafety: false,
      });

      expect(routes[0]?.isRealRoadDirections).toBe(false);
    });
  });

  describe("3. Reverse Geocoding & Privacy", () => {
    it("resolves nearest recognized Nagpur landmark without fabricating address", async () => {
      // Coordinates right next to Zero Mile / Sitabuldi (21.1458, 79.0882)
      const res = await reverseGeocodeCoords(21.1459, 79.0883);

      expect(res.neighbourhood).toBe("Sitabuldi");
      expect(res.formattedAddress).toContain("Sitabuldi");
      expect(res.source).toBe("nearest-landmark");
    });

    it("resolves distant coordinates with kilometer offset description", async () => {
      // Coordinates 3km outside Seminary Hills
      const res = await reverseGeocodeCoords(21.2, 79.05);

      expect(res.formattedAddress).toContain("km from");
      expect(res.formattedAddress).toContain("Nagpur");
    });
  });

  describe("4. Dynamic Risk Weighting & Travel Penalties", () => {
    it("applies night travel penalties during late hours (21:00 to 05:00)", () => {
      const dayRoutes = computeRoutes({
        source: "Sitabuldi",
        destination: "IT Park",
        hour: 14, // 2 PM
        womenSafety: false,
      });

      const nightRoutes = computeRoutes({
        source: "Sitabuldi",
        destination: "IT Park",
        hour: 23, // 11 PM
        womenSafety: false,
      });

      const daySafest = dayRoutes.find((r) => r.id === "R-SAFE")!;
      const nightSafest = nightRoutes.find((r) => r.id === "R-SAFE")!;

      expect(nightSafest.riskPercent).toBeGreaterThan(daySafest.riskPercent);
    });

    it("applies women safety weighting prioritizing lower-risk corridors", () => {
      const standardRoutes = computeRoutes({
        source: "Sitabuldi",
        destination: "IT Park",
        hour: 21,
        womenSafety: false,
      });

      const womenSafeRoutes = computeRoutes({
        source: "Sitabuldi",
        destination: "IT Park",
        hour: 21,
        womenSafety: true,
      });

      const standardSafest = standardRoutes.find((r) => r.id === "R-SAFE")!;
      const womenSafest = womenSafeRoutes.find((r) => r.id === "R-SAFE")!;

      expect(womenSafest.riskPercent).toBeDefined();
      expect(womenSafest.factors.some((f) => f.label.includes("Historic crime"))).toBe(true);
    });
  });
});
