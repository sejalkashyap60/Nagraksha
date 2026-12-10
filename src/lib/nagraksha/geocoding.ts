import { AREAS } from "./data";
import { calculateHaversineDistance } from "./use-geolocation";

export interface ResolvedAddress {
  formattedAddress: string;
  neighbourhood: string;
  source: "google-geocoder" | "nearest-landmark";
}

/**
 * Resolves a human-readable location description for GPS coordinates.
 * Prefers Google Maps Geocoder when available; falls back to exact distance
 * to nearest known Nagpur landmarks with zero fabrication.
 */
export async function reverseGeocodeCoords(lat: number, lng: number): Promise<ResolvedAddress> {
  // 1. Try Google Maps Geocoder if Google API is loaded
  if (typeof window !== "undefined" && window.google?.maps?.Geocoder) {
    try {
      const geocoder = new google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      if (response.results && response.results.length > 0 && response.results[0]) {
        const primary = response.results[0];
        let neighbourhood = "Nagpur";
        for (const comp of primary.address_components) {
          if (
            comp.types.includes("sublocality") ||
            comp.types.includes("neighborhood") ||
            comp.types.includes("locality")
          ) {
            neighbourhood = comp.long_name;
            break;
          }
        }
        return {
          formattedAddress: primary.formatted_address,
          neighbourhood,
          source: "google-geocoder",
        };
      }
    } catch {
      // Fall through to nearest landmark if geocoder quota or network fails
    }
  }

  // 2. Deterministic Nearest Nagpur Landmark resolution
  let closestArea = AREAS[0]!;
  let minDistanceMeters = calculateHaversineDistance(lat, lng, closestArea.lat, closestArea.lng);

  for (const area of AREAS) {
    const dist = calculateHaversineDistance(lat, lng, area.lat, area.lng);
    if (dist < minDistanceMeters) {
      minDistanceMeters = dist;
      closestArea = area;
    }
  }

  let formattedAddress = "";
  if (minDistanceMeters < 50) {
    formattedAddress = `At ${closestArea.name}, Nagpur`;
  } else if (minDistanceMeters < 1000) {
    formattedAddress = `Near ${closestArea.name} (~${minDistanceMeters}m), Nagpur`;
  } else {
    const km = (minDistanceMeters / 1000).toFixed(1);
    formattedAddress = `${km} km from ${closestArea.name} (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E), Nagpur`;
  }

  return {
    formattedAddress,
    neighbourhood: closestArea.name,
    source: "nearest-landmark",
  };
}
