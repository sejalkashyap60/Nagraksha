import { useState, useEffect, useRef, useCallback } from "react";

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export type GeolocationStatus =
  "idle" | "requesting" | "granted" | "watching" | "denied" | "unavailable" | "timeout";

export interface GeolocationState {
  coords: GeoCoordinates | null;
  accuracy: number | null; // Real meters from device GPS
  heading: number | null;
  speed: number | null;
  timestamp: number | null;
  status: GeolocationStatus;
  error: string | null;
  isTracking: boolean;
  isLowAccuracy: boolean;
  movedDistanceMeters: number;
  hasSignificantMovement: boolean;
}

/**
 * Calculates real-world Haversine distance between two coordinates in meters
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Format exact accuracy string without fabricating values
 */
export function formatAccuracy(accuracyMeters: number | null): string {
  if (accuracyMeters === null || accuracyMeters === undefined) {
    return "Location accuracy: unavailable";
  }
  const rounded = Math.round(accuracyMeters);
  return `Location accuracy: approximately ${rounded} metre${rounded === 1 ? "" : "s"}`;
}

export const SIGNIFICANT_MOVEMENT_THRESHOLD_METERS = 50;
export const LOW_ACCURACY_THRESHOLD_METERS = 100;

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    coords: null,
    accuracy: null,
    heading: null,
    speed: null,
    timestamp: null,
    status: "idle",
    error: null,
    isTracking: false,
    isLowAccuracy: false,
    movedDistanceMeters: 0,
    hasSignificantMovement: false,
  });

  const watchIdRef = useRef<number | null>(null);
  const baselineCoordsRef = useRef<GeoCoordinates | null>(null);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      isTracking: false,
      status: prev.coords ? "granted" : "idle",
    }));
  }, []);

  const handlePositionSuccess = useCallback((pos: GeolocationPosition, isWatch: boolean) => {
    const { latitude, longitude, accuracy, heading, speed } = pos.coords;
    const newCoords: GeoCoordinates = { lat: latitude, lng: longitude };
    const accuracyVal = accuracy && Number.isFinite(accuracy) ? accuracy : null;
    const isLowAccuracy = accuracyVal !== null && accuracyVal > LOW_ACCURACY_THRESHOLD_METERS;

    let movedDist = 0;
    if (baselineCoordsRef.current) {
      movedDist = calculateHaversineDistance(
        baselineCoordsRef.current.lat,
        baselineCoordsRef.current.lng,
        newCoords.lat,
        newCoords.lng,
      );
    } else {
      baselineCoordsRef.current = newCoords;
    }

    setState({
      coords: newCoords,
      accuracy: accuracyVal,
      heading: heading ?? null,
      speed: speed ?? null,
      timestamp: pos.timestamp,
      status: isWatch ? "watching" : "granted",
      error: null,
      isTracking: isWatch,
      isLowAccuracy,
      movedDistanceMeters: movedDist,
      hasSignificantMovement: movedDist >= SIGNIFICANT_MOVEMENT_THRESHOLD_METERS,
    });
  }, []);

  const handlePositionError = useCallback((err: GeolocationPositionError) => {
    let status: GeolocationStatus = "unavailable";
    let message = "Unable to retrieve device location.";

    switch (err.code) {
      case err.PERMISSION_DENIED:
        status = "denied";
        message =
          "Location access was denied. Please allow location permissions in your browser or select an origin area manually.";
        break;
      case err.POSITION_UNAVAILABLE:
        status = "unavailable";
        message =
          "GPS position is currently unavailable. Ensure device location services are enabled.";
        break;
      case err.TIMEOUT:
        status = "timeout";
        message = "Location request timed out. Please try again or check your network signal.";
        break;
    }

    setState((prev) => ({
      ...prev,
      status,
      error: message,
      isTracking: false,
    }));
  }, []);

  const requestLocation = useCallback(async (): Promise<GeoCoordinates | null> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        status: "unavailable",
        error: "Geolocation is not supported by your browser.",
      }));
      return null;
    }

    setState((prev) => ({ ...prev, status: "requesting", error: null }));

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          handlePositionSuccess(pos, false);
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          handlePositionError(err);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 14000,
          maximumAge: 0,
        },
      );
    });
  }, [handlePositionSuccess, handlePositionError]);

  const startTracking = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        status: "unavailable",
        error: "Geolocation is not supported by your browser.",
      }));
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setState((prev) => ({ ...prev, status: "requesting", error: null }));

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        handlePositionSuccess(pos, true);
      },
      (err) => {
        handlePositionError(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 3000,
      },
    );

    watchIdRef.current = id;
  }, [handlePositionSuccess, handlePositionError]);

  const resetMovementBaseline = useCallback((newBaseline?: GeoCoordinates) => {
    if (newBaseline) {
      baselineCoordsRef.current = newBaseline;
    } else {
      setState((prev) => {
        if (prev.coords) {
          baselineCoordsRef.current = prev.coords;
        }
        return {
          ...prev,
          movedDistanceMeters: 0,
          hasSignificantMovement: false,
        };
      });
    }
  }, []);

  const clearLocation = useCallback(() => {
    stopTracking();
    baselineCoordsRef.current = null;
    setState({
      coords: null,
      accuracy: null,
      heading: null,
      speed: null,
      timestamp: null,
      status: "idle",
      error: null,
      isTracking: false,
      isLowAccuracy: false,
      movedDistanceMeters: 0,
      hasSignificantMovement: false,
    });
  }, [stopTracking]);

  // Clean up watch on unmount
  useEffect(() => {
    return () => {
      if (
        watchIdRef.current !== null &&
        typeof navigator !== "undefined" &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, []);

  return {
    ...state,
    requestLocation,
    startTracking,
    stopTracking,
    resetMovementBaseline,
    clearLocation,
  };
}
