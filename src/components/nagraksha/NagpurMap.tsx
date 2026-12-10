import { useEffect, useRef, useState, useMemo } from "react";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
import { Camera, ZoomIn, ZoomOut, Info, Maximize2, ExternalLink, Navigation } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AREAS, CAMERAS, INCIDENTS, POLICE_STATIONS } from "@/lib/nagraksha/data";
import type { Area } from "@/lib/nagraksha/types";

const NAGPUR_CENTER = { lat: 21.1458, lng: 79.0882 }; // Zero Mile Stone, Nagpur

const DARK_MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#171b26" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#171b26" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#7488a6" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#c6d4e8" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8a9eb8" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#1b282e" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#283143" }],
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1b2230" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#3a475f" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1f2736" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0d141e" }],
  },
];

export interface NagpurMapProps {
  areas?: Area[] | undefined;
  height?: number | undefined;
  onSelect?: ((area: Area) => void) | undefined;
  highlight?: string[] | undefined;
  showLegend?: boolean | undefined;
  showCameras?: boolean | undefined;
  showStations?: boolean | undefined;
  showIncidents?: boolean | undefined;
  activeCameraId?: string | undefined;
  activeIncidentId?: string | undefined;

  // Live GPS and Route Props
  userLocation?:
    | {
        lat: number;
        lng: number;
        accuracy?: number | null | undefined;
        isLive?: boolean | undefined;
        label?: string | undefined;
      }
    | null
    | undefined;
  destinationLocation?:
    | {
        lat: number;
        lng: number;
        name: string;
      }
    | null
    | undefined;
  activeRouteGeometry?:
    | {
        id?: string | undefined;
        points: { lat: number; lng: number }[];
        isRealRoadDirections?: boolean | undefined;
      }
    | null
    | undefined;
  alternativeRoutesGeometry?:
    | {
        id: string;
        points: { lat: number; lng: number }[];
      }[]
    | undefined;
  onRecalculateRoute?: (() => void) | undefined;
}

export function NagpurMap({
  areas = AREAS,
  height = 420,
  onSelect,
  highlight = [],
  showLegend = true,
  showCameras = true,
  showStations = true,
  showIncidents = true,
  userLocation,
  destinationLocation,
  activeRouteGeometry,
  alternativeRoutesGeometry,
}: NagpurMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [googleMap, setGoogleMap] = useState<google.maps.Map | null>(null);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<{
    type: "area" | "camera" | "station" | "incident" | "user-location" | "destination";
    title: string;
    subtitle: string;
    meta?: string | undefined;
    actionPath?: string | undefined;
    actionLabel?: string | undefined;
  } | null>(null);

  const [, setZoomLevel] = useState(13);
  const navigate = useNavigate();

  // Dynamic references for Route and GPS overlays on Google Maps
  const userMarkerRef = useRef<google.maps.Marker | null>(null);
  const userCircleRef = useRef<google.maps.Circle | null>(null);
  const destMarkerRef = useRef<google.maps.Marker | null>(null);
  const activePolylineRef = useRef<google.maps.Polyline | null>(null);
  const altPolylinesRef = useRef<google.maps.Polyline[]>([]);

  const apiKey = (import.meta.env["VITE_GOOGLE_MAPS_API_KEY"] as string | undefined)?.trim();

  // 1. Initialize Base Google Map
  useEffect(() => {
    if (!apiKey) {
      setApiKeyMissing(true);
      return;
    }

    let isMounted = true;
    try {
      setOptions({
        key: apiKey,
        v: "weekly",
        libraries: ["places", "geometry"],
      });
    } catch {
      // Options already set
    }

    importLibrary("maps")
      .then(() => {
        if (!isMounted || !mapRef.current) return;

        const map = new google.maps.Map(mapRef.current, {
          center: NAGPUR_CENTER,
          zoom: 13,
          styles: DARK_MAP_STYLE,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: true,
          scaleControl: true,
          streetViewControl: false,
          rotateControl: false,
          fullscreenControl: true,
        });

        setGoogleMap(map);

        // Place area risk circles
        areas.forEach((area) => {
          const circleColor =
            area.riskLevel === "critical"
              ? "#ef4444"
              : area.riskLevel === "high"
                ? "#f97316"
                : area.riskLevel === "medium"
                  ? "#eab308"
                  : "#10b981";

          new google.maps.Circle({
            strokeColor: circleColor,
            strokeOpacity: 0.8,
            strokeWeight: 1.5,
            fillColor: circleColor,
            fillOpacity: 0.15,
            map,
            center: { lat: area.lat, lng: area.lng },
            radius: 500 + area.riskScore * 6,
          });

          const marker = new google.maps.Marker({
            position: { lat: area.lat, lng: area.lng },
            map,
            title: `${area.name} (Risk: ${area.riskScore})`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 6,
              fillColor: circleColor,
              fillOpacity: 0.9,
              strokeColor: "#ffffff",
              strokeWeight: 1.5,
            },
          });

          marker.addListener("click", () => {
            onSelect?.(area);
            setActiveItem({
              type: "area",
              title: `${area.name} Area`,
              subtitle: `Zone: ${area.zone} · Dominant: ${area.dominantCrime}`,
              meta: `Risk Score: ${area.riskScore} · Cameras: ${area.cameras} · Population: ${area.population.toLocaleString()}`,
            });
          });
        });

        // Police stations
        if (showStations) {
          POLICE_STATIONS.forEach((station) => {
            const stArea = areas.find((a) => a.name === station.area) ?? areas[0]!;
            const stMarker = new google.maps.Marker({
              position: { lat: stArea.lat + 0.0008, lng: stArea.lng + 0.0008 },
              map,
              title: `Police Station: ${station.name}`,
              icon: {
                path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
                scale: 5,
                fillColor: "#3b82f6",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 1,
              },
            });

            stMarker.addListener("click", () => {
              setActiveItem({
                type: "station",
                title: station.name,
                subtitle: `Area: ${station.area} · Officers: ${station.officers}`,
                meta: `Emergency Contact: ${station.phone}`,
              });
            });
          });
        }

        // Cameras
        if (showCameras) {
          CAMERAS.forEach((cam) => {
            const camArea = areas.find((a) => a.name === cam.area) ?? areas[0]!;
            const camMarker = new google.maps.Marker({
              position: { lat: camArea.lat - 0.0008, lng: camArea.lng - 0.0008 },
              map,
              title: `CCTV: ${cam.label} (${cam.id})`,
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 5,
                fillColor:
                  cam.status === "offline"
                    ? "#ef4444"
                    : cam.status === "degraded"
                      ? "#f59e0b"
                      : "#06b6d4",
                fillOpacity: 1,
                strokeColor: "#0f172a",
                strokeWeight: 1.5,
              },
            });

            camMarker.addListener("click", () => {
              setActiveItem({
                type: "camera",
                title: `${cam.id}: ${cam.label}`,
                subtitle: `Status: ${cam.status.toUpperCase()} · Uptime: ${cam.uptime}%`,
                meta: `Area: ${cam.area} · Crowd: ${cam.crowd} detected`,
                actionPath: "/police/cameras",
                actionLabel: "View CCTV Stream",
              });
            });
          });
        }

        // Active incidents
        if (showIncidents) {
          INCIDENTS.filter((i) => i.status !== "resolved").forEach((inc) => {
            const incArea = areas.find((a) => a.name === inc.area) ?? areas[0]!;
            const pos = { lat: incArea.lat + 0.001, lng: incArea.lng + 0.001 };

            const incMarker = new google.maps.Marker({
              position: pos,
              map,
              title: `Active Incident: ${inc.type}`,
              icon: {
                path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                scale: 7,
                fillColor: "#dc2626",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 1.5,
              },
            });

            incMarker.addListener("click", () => {
              setActiveItem({
                type: "incident",
                title: `${inc.id}: ${inc.type}`,
                subtitle: `${inc.area} · ${inc.time} · Confidence: ${inc.confidence}%`,
                meta: inc.summary,
                actionPath: "/police/incidents",
                actionLabel: "Inspect Incident Queue",
              });
            });
          });
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Google Maps API Loader Error:", msg);
        setLoadError(msg || "Failed to initialize Google Maps API.");
        setApiKeyMissing(true);
      });

    return () => {
      isMounted = false;
    };
  }, [apiKey, areas, showCameras, showStations, showIncidents, onSelect]);

  // 2. Manage Dynamic User GPS Location & Route Polylines on Google Map
  useEffect(() => {
    if (!googleMap) return;

    // --- User Location Marker & Accuracy Circle ---
    if (userLocation) {
      const userPos = { lat: userLocation.lat, lng: userLocation.lng };

      if (!userMarkerRef.current) {
        userMarkerRef.current = new google.maps.Marker({
          position: userPos,
          map: googleMap,
          title: "My Live Location (GPS)",
          zIndex: 1000,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: "#2563eb",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
          },
        });

        userMarkerRef.current.addListener("click", () => {
          setActiveItem({
            type: "user-location",
            title: "My Live Location (GPS)",
            subtitle: userLocation.label || "Device Current Position",
            meta: userLocation.accuracy
              ? `Accuracy: approximately ${Math.round(userLocation.accuracy)} metres`
              : "Live tracking active",
          });
        });
      } else {
        userMarkerRef.current.setPosition(userPos);
        userMarkerRef.current.setMap(googleMap);
      }

      // Accuracy radius circle
      const accRadius = Math.max(10, userLocation.accuracy || 25);
      if (!userCircleRef.current) {
        userCircleRef.current = new google.maps.Circle({
          center: userPos,
          radius: accRadius,
          map: googleMap,
          fillColor: "#3b82f6",
          fillOpacity: 0.15,
          strokeColor: "#2563eb",
          strokeOpacity: 0.5,
          strokeWeight: 1,
          zIndex: 999,
        });
      } else {
        userCircleRef.current.setCenter(userPos);
        userCircleRef.current.setRadius(accRadius);
        userCircleRef.current.setMap(googleMap);
      }
    } else {
      if (userMarkerRef.current) userMarkerRef.current.setMap(null);
      if (userCircleRef.current) userCircleRef.current.setMap(null);
    }

    // --- Destination Marker ---
    if (destinationLocation) {
      const destPos = { lat: destinationLocation.lat, lng: destinationLocation.lng };
      if (!destMarkerRef.current) {
        destMarkerRef.current = new google.maps.Marker({
          position: destPos,
          map: googleMap,
          title: `Destination: ${destinationLocation.name}`,
          zIndex: 1000,
          icon: {
            path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            scale: 7,
            fillColor: "#10b981",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });
        destMarkerRef.current.addListener("click", () => {
          setActiveItem({
            type: "destination",
            title: `Destination: ${destinationLocation.name}`,
            subtitle: "Route Endpoint",
          });
        });
      } else {
        destMarkerRef.current.setPosition(destPos);
        destMarkerRef.current.setMap(googleMap);
      }
    } else {
      if (destMarkerRef.current) destMarkerRef.current.setMap(null);
    }

    // --- Alternative Route Polylines (Muted) ---
    altPolylinesRef.current.forEach((p) => p.setMap(null));
    altPolylinesRef.current = [];

    if (alternativeRoutesGeometry && alternativeRoutesGeometry.length > 0) {
      alternativeRoutesGeometry.forEach((alt) => {
        const poly = new google.maps.Polyline({
          path: alt.points,
          geodesic: true,
          strokeColor: "#64748b",
          strokeOpacity: 0.45,
          strokeWeight: 3.5,
          map: googleMap,
          zIndex: 80,
        });
        altPolylinesRef.current.push(poly);
      });
    }

    // --- Active Highlighted Route Polyline ---
    if (activePolylineRef.current) {
      activePolylineRef.current.setMap(null);
      activePolylineRef.current = null;
    }

    if (activeRouteGeometry && activeRouteGeometry.points.length > 0) {
      activePolylineRef.current = new google.maps.Polyline({
        path: activeRouteGeometry.points,
        geodesic: true,
        strokeColor: "#0284c7",
        strokeOpacity: 0.95,
        strokeWeight: 5,
        map: googleMap,
        zIndex: 100,
      });

      // Smoothly fit bounds to embrace route
      const bounds = new google.maps.LatLngBounds();
      activeRouteGeometry.points.forEach((p) => bounds.extend(p));
      if (userLocation) bounds.extend(userLocation);
      if (destinationLocation) bounds.extend(destinationLocation);
      googleMap.fitBounds(bounds, { top: 40, bottom: 40, left: 40, right: 40 });
    }
  }, [
    googleMap,
    userLocation,
    destinationLocation,
    activeRouteGeometry,
    alternativeRoutesGeometry,
  ]);

  // Clean up overlays on unmount
  useEffect(() => {
    return () => {
      if (userMarkerRef.current) userMarkerRef.current.setMap(null);
      if (userCircleRef.current) userCircleRef.current.setMap(null);
      if (destMarkerRef.current) destMarkerRef.current.setMap(null);
      if (activePolylineRef.current) activePolylineRef.current.setMap(null);
      altPolylinesRef.current.forEach((p) => p.setMap(null));
    };
  }, []);

  // Coordinate projection bounds for fallback visual map
  const LAT_MIN = 21.09;
  const LAT_MAX = 21.18;
  const LNG_MIN = 78.98;
  const LNG_MAX = 79.115;

  const points = useMemo(
    () =>
      areas.map((a) => ({
        area: a,
        x: ((a.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100,
        y: 100 - ((a.lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100,
      })),
    [areas],
  );

  const fallbackPath = useMemo(() => {
    if (activeRouteGeometry && activeRouteGeometry.points.length > 0) {
      return activeRouteGeometry.points.map((pt) => ({
        x: ((pt.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100,
        y: 100 - ((pt.lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100,
      }));
    }
    return highlight
      .map((name) => points.find((p) => p.area.name === name))
      .filter(Boolean) as typeof points;
  }, [activeRouteGeometry, highlight, points]);

  // Fallback user location projection
  const userFallbackPos = useMemo(() => {
    if (!userLocation) return null;
    return {
      x: ((userLocation.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100,
      y: 100 - ((userLocation.lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100,
    };
  }, [userLocation]);

  // Fallback destination projection
  const destFallbackPos = useMemo(() => {
    if (!destinationLocation) return null;
    return {
      x: ((destinationLocation.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100,
      y: 100 - ((destinationLocation.lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100,
    };
  }, [destinationLocation]);

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-border bg-[#0f141c]"
      style={{ height }}
    >
      {/* Real Google Maps Container */}
      {!apiKeyMissing && !loadError ? (
        <div ref={mapRef} className="size-full" />
      ) : (
        /* Interactive Precision Fallback Map with Real Coordinates & Missing Key Notice */
        <div className="relative size-full select-none">
          {/* Missing API Key Notice Banner */}
          <div className="absolute left-3 top-3 z-30 max-w-sm rounded-md border border-amber-500/30 bg-background/90 p-2.5 text-xs shadow-lg backdrop-blur">
            <div className="flex items-start gap-2">
              <Info className="size-4 shrink-0 text-amber-500 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Google Maps Key Advisory</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Set <code className="font-mono text-primary">VITE_GOOGLE_MAPS_API_KEY</code> in{" "}
                  <code className="font-mono">.env</code> to enable live road directions.
                  Interactive geospatial fallback projection active (Nagpur 21.1458° N, 79.0882° E).
                </p>
              </div>
            </div>
          </div>

          {/* SVG Map Canvas */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            <defs>
              <pattern id="nk-real-grid" width="5" height="5" patternUnits="userSpaceOnUse">
                <path
                  d="M 5 0 L 0 0 0 5"
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.1"
                />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#nk-real-grid)" />

            {/* Nagpur Major Arteries */}
            <path
              d="M 4 62 C 25 48, 45 55, 62 38 S 88 28, 97 22"
              fill="none"
              stroke="#263445"
              strokeWidth="0.9"
            />
            <path
              d="M 12 96 C 28 74, 44 66, 58 44 S 74 14, 82 4"
              fill="none"
              stroke="#263445"
              strokeWidth="0.9"
            />
            <path
              d="M 0 30 C 22 34, 42 30, 66 46 S 90 72, 100 82"
              fill="none"
              stroke="#263445"
              strokeWidth="0.7"
            />
            <circle
              cx="52"
              cy="45"
              r="26"
              fill="none"
              stroke="#1e293b"
              strokeWidth="0.5"
              strokeDasharray="1.5 1.5"
            />

            {/* Risk Halos */}
            {points.map(({ area, x, y }) => {
              const fillColor =
                area.riskLevel === "critical"
                  ? "#ef4444"
                  : area.riskLevel === "high"
                    ? "#f97316"
                    : area.riskLevel === "medium"
                      ? "#eab308"
                      : "#10b981";
              return (
                <circle
                  key={`halo-${area.id}`}
                  cx={x}
                  cy={y}
                  r={4 + area.riskScore / 10}
                  fill={fillColor}
                  opacity={0.16}
                />
              );
            })}

            {/* Fallback Active Route Polyline */}
            {fallbackPath.length > 1 && (
              <polyline
                points={fallbackPath.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.5"
                strokeDasharray="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Fallback Live User GPS Marker */}
            {userFallbackPos && (
              <g>
                <circle
                  cx={userFallbackPos.x}
                  cy={userFallbackPos.y}
                  r={Math.min(12, Math.max(4, (userLocation?.accuracy || 20) / 10))}
                  fill="#3b82f6"
                  opacity="0.25"
                />
                <circle
                  cx={userFallbackPos.x}
                  cy={userFallbackPos.y}
                  r="2.2"
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth="0.6"
                />
              </g>
            )}

            {/* Fallback Destination Marker */}
            {destFallbackPos && (
              <circle
                cx={destFallbackPos.x}
                cy={destFallbackPos.y}
                r="2.2"
                fill="#10b981"
                stroke="#ffffff"
                strokeWidth="0.6"
              />
            )}
          </svg>

          {/* Area Markers overlay */}
          {points.map(({ area, x, y }) => (
            <button
              key={area.id}
              type="button"
              onClick={() => {
                onSelect?.(area);
                setActiveItem({
                  type: "area",
                  title: `${area.name} Area`,
                  subtitle: `Zone: ${area.zone} · Dominant: ${area.dominantCrime}`,
                  meta: `Risk Score: ${area.riskScore} · Cameras: ${area.cameras}`,
                });
              }}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
              title={`${area.name} — Score: ${area.riskScore}`}
            >
              <span
                className={`block size-3.5 rounded-full ring-2 ring-background transition-transform duration-200 group-hover:scale-125 ${
                  area.riskLevel === "critical"
                    ? "bg-red-500 shadow-[0_0_10px_#ef4444]"
                    : area.riskLevel === "high"
                      ? "bg-orange-500"
                      : area.riskLevel === "medium"
                        ? "bg-yellow-500"
                        : "bg-emerald-500"
                }`}
              />
              <span className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium text-white/80 drop-shadow">
                {area.name}
              </span>
            </button>
          ))}

          {/* User Location Label Overlay */}
          {userFallbackPos && (
            <div
              style={{ left: `${userFallbackPos.x}%`, top: `${userFallbackPos.y}%` }}
              className="absolute z-25 -translate-x-1/2 -translate-y-full pb-2"
            >
              <span className="flex items-center gap-1 rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-md">
                <Navigation className="size-2.5 animate-pulse" /> My Location
              </span>
            </div>
          )}

          {/* Destination Label Overlay */}
          {destFallbackPos && destinationLocation && (
            <div
              style={{ left: `${destFallbackPos.x}%`, top: `${destFallbackPos.y}%` }}
              className="absolute z-25 -translate-x-1/2 -translate-y-full pb-2"
            >
              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-md">
                🏁 {destinationLocation.name}
              </span>
            </div>
          )}

          {/* Interactive Cameras overlay on fallback */}
          {showCameras &&
            CAMERAS.map((cam, idx) => {
              const camArea = points.find((p) => p.area.name === cam.area);
              if (!camArea) return null;
              const cx = camArea.x + (idx % 2 === 0 ? 3 : -3);
              const cy = camArea.y - 2;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    setActiveItem({
                      type: "camera",
                      title: `${cam.id} · ${cam.label}`,
                      subtitle: `Status: ${cam.status.toUpperCase()} · Crowd: ${cam.crowd} subjects`,
                      meta: `Location: ${cam.area} · Uptime: ${cam.uptime}%`,
                      actionPath: "/police/cameras",
                      actionLabel: "View CCTV Feed",
                    });
                  }}
                  style={{ left: `${cx}%`, top: `${cy}%` }}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2 group"
                  title={`CCTV ${cam.id}`}
                >
                  <span
                    className={`grid size-4 place-items-center rounded-sm ${
                      cam.status === "offline"
                        ? "bg-red-600 text-white"
                        : cam.status === "degraded"
                          ? "bg-amber-600 text-white"
                          : "bg-blue-600 text-white"
                    } shadow-sm group-hover:scale-110 transition-transform`}
                  >
                    <Camera className="size-2.5" />
                  </span>
                </button>
              );
            })}
        </div>
      )}

      {/* Map Controls */}
      <div className="absolute right-3 top-3 z-30 flex flex-col gap-1.5">
        <Button
          variant="secondary"
          size="icon"
          className="size-8 rounded-md bg-background/85 backdrop-blur"
          onClick={() => {
            if (googleMap) {
              googleMap.setZoom((googleMap.getZoom() || 13) + 1);
            } else {
              setZoomLevel((z) => Math.min(18, z + 1));
            }
          }}
          title="Zoom In"
        >
          <ZoomIn className="size-3.5" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="size-8 rounded-md bg-background/85 backdrop-blur"
          onClick={() => {
            if (googleMap) {
              googleMap.setZoom((googleMap.getZoom() || 13) - 1);
            } else {
              setZoomLevel((z) => Math.max(10, z - 1));
            }
          }}
          title="Zoom Out"
        >
          <ZoomOut className="size-3.5" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="size-8 rounded-md bg-background/85 backdrop-blur"
          onClick={() => {
            if (googleMap) {
              if (userLocation) {
                googleMap.panTo({ lat: userLocation.lat, lng: userLocation.lng });
                googleMap.setZoom(15);
              } else {
                googleMap.setCenter(NAGPUR_CENTER);
                googleMap.setZoom(13);
              }
            }
          }}
          title={userLocation ? "Center on My Location" : "Reset to Nagpur Center"}
        >
          <Maximize2 className="size-3.5" />
        </Button>
      </div>

      {/* Selected Marker Detail Card */}
      {activeItem && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-30 sm:max-w-xs rounded-lg border border-border bg-background/95 p-3.5 shadow-xl backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-primary">
                {activeItem.type}
              </span>
              <p className="text-sm font-semibold">{activeItem.title}</p>
            </div>
            <button
              onClick={() => setActiveItem(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{activeItem.subtitle}</p>
          {activeItem.meta && <p className="mt-1 text-xs text-foreground/80">{activeItem.meta}</p>}
          {activeItem.actionPath && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2.5 h-7 w-full text-xs gap-1.5"
              onClick={() =>
                navigate({ to: activeItem.actionPath as unknown as "/police/cameras" })
              }
            >
              <ExternalLink className="size-3" />
              {activeItem.actionLabel || "View"}
            </Button>
          )}
        </div>
      )}

      {/* Map Legend */}
      {showLegend && (
        <div className="absolute bottom-3 right-3 z-20 flex flex-wrap items-center gap-2 rounded-md border border-border/80 bg-background/85 px-3 py-1.5 text-[11px] backdrop-blur">
          {userLocation && (
            <span className="flex items-center gap-1.5 text-blue-400 font-medium pr-1 border-r border-border">
              <span className="size-2 rounded-full bg-blue-500 animate-ping" /> My GPS
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-red-500" /> Critical
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-orange-500" /> High
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-yellow-500" /> Medium
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" /> Low
          </span>
          <span className="flex items-center gap-1 text-muted-foreground pl-1 border-l border-border">
            <Camera className="size-3 text-blue-400" /> CCTV
          </span>
        </div>
      )}
    </div>
  );
}
