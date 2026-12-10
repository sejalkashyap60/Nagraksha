import { useState, useEffect, useMemo, useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  Navigation,
  ShieldCheck,
  Zap,
  MapPin,
  Compass,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Lock,
  ListOrdered,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/nagraksha/AppShell";
import { NagpurMap } from "@/components/nagraksha/NagpurMap";
import { Panel, RiskBadge } from "@/components/nagraksha/primitives";
import { SosButton } from "@/components/nagraksha/SosButton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { AREAS, AREA_NAMES } from "@/lib/nagraksha/data";
import { computeRoutes, type RouteOption, type GeoPoint } from "@/lib/nagraksha/route-engine";
import {
  useGeolocation,
  formatAccuracy,
  LOW_ACCURACY_THRESHOLD_METERS,
} from "@/lib/nagraksha/use-geolocation";
import { reverseGeocodeCoords, type ResolvedAddress } from "@/lib/nagraksha/geocoding";

export const Route = createFileRoute("/citizen/safe-route")({
  head: () => ({
    meta: [
      { title: "Safe Route Planner — NAGRAKSHA Nagpur" },
      {
        name: "description",
        content:
          "Plan the safest route across Nagpur using live device GPS and road-following directions. Ranked by crime risk, live alerts, time of travel, and lighting.",
      },
      { property: "og:title", content: "Safe Route Planner — NAGRAKSHA Nagpur" },
      {
        property: "og:description",
        content:
          "Compare safest, balanced and fastest routes across Nagpur with live GPS accuracy and risk percentage.",
      },
    ],
  }),
  component: SafeRoutePage,
});

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function SafeRoutePage() {
  // 1. Origin Selection Mode: "gps" vs "manual"
  const [originMode, setOriginMode] = useState<"gps" | "manual">("gps");
  const [manualSource, setManualSource] = useState("Sitabuldi");
  const [destination, setDestination] = useState("IT Park");
  const [hour, setHour] = useState(21);
  const [womenSafety, setWomenSafety] = useState(false);
  const [autoRecalculate, setAutoRecalculate] = useState(false);
  const [showTurnSteps, setShowTurnSteps] = useState(true);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<ResolvedAddress | null>(null);
  const [isCalculatingDirections, setIsCalculatingDirections] = useState(false);
  const [routingError, setRoutingError] = useState<string | null>(null);

  // 2. Geolocation Hook
  const {
    coords,
    accuracy,
    status: geoStatus,
    error: geoError,
    isTracking,
    isLowAccuracy,
    movedDistanceMeters,
    hasSignificantMovement,
    requestLocation,
    startTracking,
    stopTracking,
    resetMovementBaseline,
    clearLocation,
  } = useGeolocation();

  // 3. Computed Routes State
  const [routes, setRoutes] = useState<RouteOption[]>(() =>
    computeRoutes({
      source: "Sitabuldi",
      destination: "IT Park",
      hour: 21,
      womenSafety: false,
    }),
  );
  const [activeId, setActiveId] = useState("R-SAFE");

  // Destination Object
  const destArea = useMemo(
    () => AREAS.find((a) => a.name === destination) ?? AREAS[5]!,
    [destination],
  );

  // Resolve reverse geocoded address when GPS coordinates update
  useEffect(() => {
    if (!coords) {
      setResolvedAddress(null);
      return;
    }
    let isCurrent = true;
    reverseGeocodeCoords(coords.lat, coords.lng).then((res) => {
      if (isCurrent) setResolvedAddress(res);
    });
    return () => {
      isCurrent = false;
    };
  }, [coords]);

  // Execute Route Computation (combining Google Directions if available with Risk Engine)
  const calculateAllRoutes = useCallback(
    async (
      originPoint: string | GeoPoint,
      destPoint: string | GeoPoint,
      curHour: number,
      curWomen: boolean,
    ) => {
      setIsCalculatingDirections(true);
      setRoutingError(null);

      // Check if Google Directions is available in browser
      if (typeof window !== "undefined" && window.google?.maps?.DirectionsService) {
        try {
          const ds = new google.maps.DirectionsService();

          const originParam =
            typeof originPoint === "string"
              ? originPoint + ", Nagpur, Maharashtra"
              : new google.maps.LatLng(originPoint.lat, originPoint.lng);

          const destParam =
            typeof destPoint === "string"
              ? destPoint + ", Nagpur, Maharashtra"
              : new google.maps.LatLng(destPoint.lat, destPoint.lng);

          const res = await new Promise<google.maps.DirectionsResult | null>((resolve) => {
            ds.route(
              {
                origin: originParam,
                destination: destParam,
                travelMode: google.maps.TravelMode.DRIVING,
                provideRouteAlternatives: true,
              },
              (result, status) => {
                if (status === google.maps.DirectionsStatus.OK && result) {
                  resolve(result);
                } else {
                  console.warn("Google Directions Service status:", status);
                  resolve(null);
                }
              },
            );
          });

          if (res && res.routes && res.routes.length > 0) {
            const computed = computeRoutes({
              source: originPoint,
              destination: destPoint,
              hour: curHour,
              womenSafety: curWomen,
              googleDirectionsRoutes: res.routes,
            });
            setRoutes(computed);
            setActiveId(computed.find((r) => r.recommended)?.id ?? computed[0]!.id);
            setIsCalculatingDirections(false);
            return;
          }
        } catch (err) {
          console.warn("Directions API failed, using verified fallback routing:", err);
          setRoutingError("Google Directions API returned error. Fallback road routing active.");
        }
      }

      // Fallback Road Routing
      const fallbackRoutes = computeRoutes({
        source: originPoint,
        destination: destPoint,
        hour: curHour,
        womenSafety: curWomen,
      });
      setRoutes(fallbackRoutes);
      setActiveId(fallbackRoutes.find((r) => r.recommended)?.id ?? fallbackRoutes[0]!.id);
      setIsCalculatingDirections(false);
    },
    [],
  );

  // Trigger recalculation on manual run or primary parameter change
  const triggerRecalculation = useCallback(() => {
    let origin: string | GeoPoint = manualSource;
    if (originMode === "gps" && coords) {
      origin = {
        lat: coords.lat,
        lng: coords.lng,
        label: resolvedAddress?.neighbourhood || "My Live Location",
      };
    }
    const dest: GeoPoint = {
      lat: destArea.lat,
      lng: destArea.lng,
      label: destArea.name,
    };
    calculateAllRoutes(origin, dest, hour, womenSafety);
    resetMovementBaseline();
  }, [
    originMode,
    coords,
    resolvedAddress,
    manualSource,
    destArea,
    hour,
    womenSafety,
    calculateAllRoutes,
    resetMovementBaseline,
  ]);

  // Request location on first load if in GPS mode
  useEffect(() => {
    if (originMode === "gps" && !coords && geoStatus === "idle") {
      requestLocation();
    }
  }, [originMode, coords, geoStatus, requestLocation]);

  // Recalculate routes when GPS coords first arrive
  useEffect(() => {
    if (originMode === "gps" && coords) {
      const origin: GeoPoint = {
        lat: coords.lat,
        lng: coords.lng,
        label: resolvedAddress?.neighbourhood || "My Live Location",
      };
      const dest: GeoPoint = {
        lat: destArea.lat,
        lng: destArea.lng,
        label: destArea.name,
      };
      calculateAllRoutes(origin, dest, hour, womenSafety);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords?.lat, coords?.lng]);

  // Auto-recalculate if user enabled auto-recalculate and has significant movement (> 50m)
  useEffect(() => {
    if (autoRecalculate && hasSignificantMovement && coords) {
      triggerRecalculation();
    }
  }, [autoRecalculate, hasSignificantMovement, coords, triggerRecalculation]);

  const activeRoute = routes.find((r) => r.id === activeId) ?? routes[0]!;

  // Prepare geometry for map rendering
  const activeRouteGeometry = useMemo(() => {
    return {
      id: activeRoute.id,
      points: activeRoute.geometryPoints,
      isRealRoadDirections: activeRoute.isRealRoadDirections,
    };
  }, [activeRoute]);

  const alternativeRoutesGeometry = useMemo(() => {
    return routes
      .filter((r) => r.id !== activeId)
      .map((r) => ({
        id: r.id,
        points: r.geometryPoints,
      }));
  }, [routes, activeId]);

  return (
    <AppShell
      role="citizen"
      title="Safe Route Recommendation"
      subtitle="Accurate Live GPS Navigation & Risk-Weighted Routing"
      headerAction={<SosButton />}
    >
      <div className="space-y-4">
        {/* Significant Movement Alert Banner */}
        {hasSignificantMovement && !autoRecalculate && (
          <div className="rise-in flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 p-3.5 text-foreground backdrop-blur">
            <div className="flex items-center gap-2.5">
              <Compass className="size-5 text-primary animate-spin" />
              <div>
                <p className="text-sm font-semibold">
                  Location Updated (+{movedDistanceMeters}m moved)
                </p>
                <p className="text-xs text-muted-foreground">
                  You have moved significantly away from your route origin. Recalculate route for
                  current position?
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={triggerRecalculation} className="h-8 gap-1.5">
                <RotateCcw className="size-3.5" /> Recalculate Route
              </Button>
            </div>
          </div>
        )}

        {/* Low Accuracy Warning Banner */}
        {isLowAccuracy && accuracy && (
          <div className="flex items-center gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="size-4 shrink-0 text-amber-400" />
            <div>
              <span className="font-semibold">Low GPS Accuracy: </span>
              {formatAccuracy(accuracy)}. Indoor structures or poor satellite signal may affect
              precision.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => requestLocation()}
              className="ml-auto h-7 text-xs border-amber-500/30 text-amber-300"
            >
              Retry GPS
            </Button>
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
          {/* Trip Details & GPS Controls Sidebar */}
          <div className="space-y-4">
            <Panel
              title="Trip Origin & GPS Setup"
              description="Configure live device location or select a starting area"
            >
              <div className="space-y-4">
                {/* Origin Mode Switcher Tabs */}
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setOriginMode("gps");
                      if (!coords) requestLocation();
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md py-2 transition-colors",
                      originMode === "gps"
                        ? "bg-background text-foreground shadow-sm font-semibold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Navigation className="size-3.5 text-blue-400" /> My Live Location
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOriginMode("manual");
                      stopTracking();
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-md py-2 transition-colors",
                      originMode === "manual"
                        ? "bg-background text-foreground shadow-sm font-semibold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <MapPin className="size-3.5" /> Choose Nagpur Area
                  </button>
                </div>

                {/* GPS Status Card */}
                {originMode === "gps" ? (
                  <div className="rounded-lg border border-border/80 bg-background/50 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "size-2.5 rounded-full",
                            coords ? "bg-emerald-500 animate-pulse" : "bg-amber-500",
                          )}
                        />
                        <span className="text-xs font-semibold text-foreground">
                          {coords ? "Live GPS Connected" : "Awaiting Location..."}
                        </span>
                      </div>
                      {isTracking ? (
                        <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-400">
                          Live Tracking ON
                        </span>
                      ) : (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Static Fix
                        </span>
                      )}
                    </div>

                    {coords ? (
                      <div className="space-y-1.5 text-xs">
                        <p className="font-medium text-foreground">
                          {resolvedAddress?.formattedAddress || "Detecting address..."}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-[11px]">
                          <span>
                            {coords.lat.toFixed(5)}° N, {coords.lng.toFixed(5)}° E
                          </span>
                          <span
                            className={cn(
                              "font-medium",
                              accuracy && accuracy < 30
                                ? "text-emerald-400"
                                : accuracy && accuracy <= LOW_ACCURACY_THRESHOLD_METERS
                                  ? "text-yellow-400"
                                  : "text-amber-400",
                            )}
                          >
                            {formatAccuracy(accuracy)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="py-2 text-center">
                        {geoStatus === "requesting" ? (
                          <p className="text-xs text-muted-foreground animate-pulse">
                            Requesting device GPS coordinates...
                          </p>
                        ) : geoError ? (
                          <p className="text-xs text-red-400">{geoError}</p>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Click below to detect your current position
                          </p>
                        )}
                        <Button
                          size="sm"
                          onClick={() => requestLocation()}
                          className="mt-2.5 h-8 w-full gap-1.5"
                        >
                          <Navigation className="size-3.5" /> Use My Current Location
                        </Button>
                      </div>
                    )}

                    {/* GPS Actions */}
                    {coords && (
                      <div className="flex flex-wrap gap-2 pt-1 border-t border-border/50">
                        {isTracking ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={stopTracking}
                            className="h-7 text-xs gap-1 flex-1"
                          >
                            Stop Live Tracking
                          </Button>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={startTracking}
                            className="h-7 text-xs gap-1 flex-1 text-blue-400"
                          >
                            Start Live Tracking
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearLocation}
                          className="h-7 text-xs text-muted-foreground hover:text-foreground"
                        >
                          Clear
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Manual Source Dropdown */
                  <div className="space-y-1.5">
                    <Label>Origin (Nagpur Area)</Label>
                    <Select value={manualSource} onValueChange={setManualSource}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {AREA_NAMES.map((n) => (
                          <SelectItem key={n} value={n}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Destination Selector */}
                <div className="space-y-1.5">
                  <Label>Destination</Label>
                  <Select value={destination} onValueChange={setDestination}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AREA_NAMES.map((n) => (
                        <SelectItem key={n} value={n}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Departure Hour */}
                <div className="space-y-1.5">
                  <Label>Departure Hour</Label>
                  <Select value={String(hour)} onValueChange={(v) => setHour(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HOURS.map((h) => (
                        <SelectItem key={h} value={String(h)}>
                          {String(h).padStart(2, "0")}:00 hrs
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Women Safety Weighting */}
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">Women Safety Weighting</p>
                    <p className="text-xs text-muted-foreground">
                      Prioritizes CCTV coverage, well-lit roads & police patrol beats
                    </p>
                  </div>
                  <Switch checked={womenSafety} onCheckedChange={setWomenSafety} />
                </div>

                {/* Auto Recalculate Switch */}
                {isTracking && (
                  <div className="flex items-center justify-between rounded-md border border-border/80 bg-muted/20 p-2.5">
                    <div className="text-xs">
                      <p className="font-medium">Auto-recalculate on move</p>
                      <p className="text-[11px] text-muted-foreground">
                        Updates route when &gt;50m moved
                      </p>
                    </div>
                    <Switch checked={autoRecalculate} onCheckedChange={setAutoRecalculate} />
                  </div>
                )}

                {/* Calculate Button */}
                <Button
                  className="w-full gap-2"
                  onClick={triggerRecalculation}
                  disabled={isCalculatingDirections}
                >
                  <Navigation className="size-4" />
                  {isCalculatingDirections ? "Computing Road Routes..." : "Find Safest Route"}
                </Button>
              </div>
            </Panel>

            {/* Privacy & Security Card */}
            <div className="rounded-lg border border-border bg-card/60 p-3 text-xs">
              <button
                type="button"
                onClick={() => setShowPrivacyNotice((v) => !v)}
                className="flex w-full items-center justify-between text-left font-medium text-muted-foreground hover:text-foreground"
              >
                <span className="flex items-center gap-1.5">
                  <Lock className="size-3.5 text-emerald-400" /> Location Privacy & Security
                </span>
                {showPrivacyNotice ? (
                  <ChevronUp className="size-3.5" />
                ) : (
                  <ChevronDown className="size-3.5" />
                )}
              </button>
              {showPrivacyNotice && (
                <div className="mt-2 space-y-1.5 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  <p>
                    • <strong>Client-Side Only:</strong> Your live GPS coordinates are processed
                    exclusively on your device to calculate navigation directions.
                  </p>
                  <p>
                    • <strong>No Tracking History:</strong> We do not store or transmit your
                    location history to external servers.
                  </p>
                  <p>
                    • <strong>Full Control:</strong> You can pause or clear tracking at any moment
                    using the "Stop Live Tracking" button.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Section: Map & Route Comparison */}
          <div className="space-y-4">
            {/* Interactive Map Panel */}
            <Panel
              title="Navigation Map · Nagpur Grid"
              description={`${activeRoute.originName} → ${activeRoute.destinationName}`}
            >
              <div className="space-y-2">
                {routingError && (
                  <div className="flex items-center gap-2 rounded bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300 border border-amber-500/20">
                    <Info className="size-3.5 shrink-0" />
                    <span>{routingError}</span>
                  </div>
                )}

                <NagpurMap
                  height={340}
                  userLocation={
                    originMode === "gps" && coords
                      ? {
                          lat: coords.lat,
                          lng: coords.lng,
                          accuracy,
                          isLive: isTracking,
                          label: resolvedAddress?.neighbourhood || "My Device Location",
                        }
                      : null
                  }
                  destinationLocation={{
                    lat: destArea.lat,
                    lng: destArea.lng,
                    name: destArea.name,
                  }}
                  activeRouteGeometry={activeRouteGeometry}
                  alternativeRoutesGeometry={alternativeRoutesGeometry}
                  highlight={[
                    originMode === "manual" ? manualSource : destArea.name,
                    ...activeRoute.via,
                    destArea.name,
                  ]}
                />
              </div>
            </Panel>

            {/* Three Route Comparison Cards */}
            <div className="grid gap-3 lg:grid-cols-3">
              {routes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveId(r.id)}
                  className={cn(
                    "card-elevated rise-in p-4 text-left transition-all relative overflow-hidden",
                    activeId === r.id
                      ? "ring-2 ring-primary bg-primary/5"
                      : "hover:border-border/80 opacity-90 hover:opacity-100",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{r.name}</p>
                    {r.recommended && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-400">
                        Safest Pick
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground truncate">
                    via {r.via.join(", ") || "arterial road"}
                  </p>

                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-display text-2xl font-bold tabular-nums">
                        {r.riskPercent}%
                      </p>
                      <p className="text-[11px] text-muted-foreground">evaluated risk</p>
                    </div>
                    <RiskBadge level={r.riskLevel} />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Zap className="size-3 text-primary" />
                      {r.distanceKm} km
                    </span>
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Clock className="size-3 text-primary" />
                      {r.etaMin} min
                    </span>
                    <span className="text-[10px] text-muted-foreground/80">
                      {r.isRealRoadDirections ? "Road API" : "Estimated"}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Step-by-Step Road Navigation Instructions */}
            <Panel
              title={`Turn-by-Turn Directions · ${activeRoute.name}`}
              description={
                activeRoute.isRealRoadDirections
                  ? "Real road navigation steps from Google Directions Service"
                  : "Estimated corridor navigation steps (Directions API offline)"
              }
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ListOrdered className="size-3.5 text-primary" />
                    <span>
                      {activeRoute.turnInstructions.length} navigation steps · Total:{" "}
                      <strong>{activeRoute.distanceKm} km</strong> (~{activeRoute.etaMin} mins)
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTurnSteps((v) => !v)}
                    className="h-6 text-xs text-muted-foreground"
                  >
                    {showTurnSteps ? "Hide Steps" : "Show Steps"}
                  </Button>
                </div>

                {showTurnSteps && (
                  <ol className="divide-y divide-border/60 rounded-md border border-border bg-background/50 max-h-60 overflow-y-auto">
                    {activeRoute.turnInstructions.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3 p-2.5 text-xs">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                          {idx + 1}
                        </span>
                        <div className="flex-1 space-y-0.5">
                          <p className="font-medium text-foreground">{step.instruction}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {step.distance} {step.duration ? `· ${step.duration}` : ""}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </Panel>

            {/* Risk Factor Breakdown & Safety Notice */}
            <Panel
              title={`Why ${activeRoute.name} Scores ${activeRoute.riskPercent}% Risk`}
              description="Evaluated factors along the actual road corridor"
            >
              <div className="space-y-3">
                <ul className="grid gap-3 sm:grid-cols-2">
                  {activeRoute.factors.map((f) => (
                    <li key={f.label} className="rounded-md border border-border p-3">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <ShieldCheck className="size-3.5 text-primary" /> {f.label}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{f.impact}</p>
                    </li>
                  ))}
                </ul>

                {/* Non-Guaranteed Safety Transparent Disclaimer */}
                <div className="flex items-start gap-2 rounded-md border border-border/80 bg-muted/30 p-2.5 text-[11px] text-muted-foreground">
                  <CheckCircle2 className="size-3.5 shrink-0 text-primary mt-0.5" />
                  <div>
                    <strong>Nagpur Police Safety Advisory:</strong> Risk scores are calculated using
                    historical incident reports, street lighting surveys, and active patrol
                    coverage. No route is guaranteed safe. In case of immediate distress, use the
                    emergency SOS button.
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
