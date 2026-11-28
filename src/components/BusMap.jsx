import { Component, useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { AlertTriangle, Crosshair, RotateCcw } from 'lucide-react';
import { BUS_STOPS, ROUTE_MAP, ROUTES, STOP_MAP } from '../data/busData';
import { resolveBusLocation } from '../utils/locationFreshness';
import BusMarker from './BusMarker';
import LocationAccuracyCircle from './LocationAccuracyCircle';

class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function createStopDivIcon() {
  return L.divIcon({
    className: 'gobus-stop-icon',
    html: '<div style="width:12px;height:12px;border-radius:9999px;background:#0F172A;border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(15,23,42,0.4);"></div>',
    iconSize: [12, 12],
    iconAnchor: [6, 6],
    popupAnchor: [0, -8],
  });
}

function MapViewportController({
  bounds,
  focusCoords,
  followSelected,
  onUserPan,
  resetTrigger,
}) {
  const map = useMap();

  useMapEvents({
    dragstart: () => {
      if (followSelected) onUserPan?.();
    },
  });

  useEffect(() => {
    if (
      followSelected &&
      focusCoords &&
      Number.isFinite(focusCoords.lat) &&
      Number.isFinite(focusCoords.lng)
    ) {
      map.panTo([focusCoords.lat, focusCoords.lng], { animate: true });
    }
  }, [map, focusCoords, followSelected]);

  useEffect(() => {
    if (bounds && bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [32, 32] });
    }
  }, [map, bounds, resetTrigger]);

  return null;
}

export default function BusMap({
  buses,
  selectedBus,
  locationsByTripId = {},
  nowMs,
  onSelectBus,
  resetTrigger,
  onResetView,
}) {
  const [tileWarning, setTileWarning] = useState(false);
  const [followSelected, setFollowSelected] = useState(false);

  const validStops = useMemo(
    () =>
      BUS_STOPS.filter(
        (s) =>
          s.coordinates &&
          Number.isFinite(s.coordinates.lat) &&
          Number.isFinite(s.coordinates.lng)
      ),
    []
  );

  const allBounds = useMemo(
    () => validStops.map((s) => [s.coordinates.lat, s.coordinates.lng]),
    [validStops]
  );

  const selectedRoute = selectedBus ? ROUTE_MAP[selectedBus.routeId] : null;

  const {
    completedPositions,
    remainingPositions,
    selectedBusCoords,
    selectedResolvedLocation,
  } = useMemo(() => {
    if (!selectedBus || !selectedRoute) {
      return {
        completedPositions: [],
        remainingPositions: [],
        selectedBusCoords: null,
        selectedResolvedLocation: null,
      };
    }

    const idx = Math.min(
      Math.max(0, selectedBus.currentStopIndex || 0),
      selectedRoute.stopIds.length - 1
    );

    const stopCoords = selectedRoute.stopIds
      .map((id) => STOP_MAP[id]?.coordinates)
      .filter((c) => c && Number.isFinite(c.lat) && Number.isFinite(c.lng));

    const completed = stopCoords.slice(0, idx + 1).map((c) => [c.lat, c.lng]);
    const remaining = stopCoords.slice(idx).map((c) => [c.lat, c.lng]);
    const currentCoord = STOP_MAP[selectedRoute.stopIds[idx]]?.coordinates || null;

    const resolved = resolveBusLocation(
      selectedBus,
      locationsByTripId[selectedBus.id],
      currentCoord,
      nowMs
    );

    const focusCoord =
      resolved.latitude !== null && resolved.longitude !== null
        ? { lat: resolved.latitude, lng: resolved.longitude }
        : currentCoord;

    return {
      completedPositions: completed,
      remainingPositions: remaining,
      selectedBusCoords: focusCoord,
      selectedResolvedLocation: resolved,
    };
  }, [selectedBus, selectedRoute, locationsByTripId, nowMs]);

  const stopIcon = useMemo(() => createStopDivIcon(), []);

  const fallbackUI = (
    <div className="card-surface flex h-[380px] flex-col items-center justify-center p-6 text-center sm:h-[480px]">
      <AlertTriangle className="h-10 w-10 text-[#F59E0B]" />
      <p className="mt-3 text-sm font-bold text-[#0F172A]">
        Map temporarily unavailable.
      </p>
      <p className="mt-1 max-w-md text-xs text-[#64748B]">
        You can still view bus locations and journey progress using the route timeline.
      </p>
    </div>
  );

  if (validStops.length === 0) {
    return fallbackUI;
  }

  return (
    <MapErrorBoundary fallback={fallbackUI}>
      <div className="card-surface relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2.5">
          <p className="text-xs font-bold text-[#0F172A]">
            {selectedBus
              ? `${selectedBus.name} (${selectedBus.registrationNumber}) • ${
                  selectedResolvedLocation?.sourceLabel || 'Fallback'
                }`
              : 'Eastern Province Corridor'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {selectedBus && (
              <button
                type="button"
                onClick={() => setFollowSelected((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  followSelected
                    ? 'border-[#059669] bg-emerald-50 text-[#047857]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {followSelected ? 'Stop Following' : 'Follow Selected Bus'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setFollowSelected(false);
                onResetView();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              <span>Reset Map View</span>
            </button>
          </div>
        </div>

        {tileWarning && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>
              Map tiles could not load. You can still view bus markers and the route
              timeline below.
            </span>
          </div>
        )}

        <div className="h-[380px] w-full sm:h-[480px]">
          <MapContainer
            center={[7.4167, 81.8167]}
            zoom={10}
            scrollWheelZoom={true}
            className="h-full w-full z-0"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{
                tileerror: () => setTileWarning(true),
              }}
            />

            <MapViewportController
              bounds={allBounds}
              focusCoords={selectedBusCoords}
              followSelected={followSelected}
              onUserPan={() => setFollowSelected(false)}
              resetTrigger={resetTrigger}
            />

            {completedPositions.length >= 2 && (
              <Polyline
                positions={completedPositions}
                pathOptions={{ color: '#64748B', weight: 4, dashArray: '6 6' }}
              />
            )}
            {remainingPositions.length >= 2 && (
              <Polyline
                positions={remainingPositions}
                pathOptions={{ color: '#2563EB', weight: 5, opacity: 0.85 }}
              />
            )}

            <LocationAccuracyCircle resolvedLocation={selectedResolvedLocation} />

            {validStops.map((stop) => {
              const servingRoutes = ROUTES.filter((r) => r.stopIds.includes(stop.id));
              return (
                <Marker
                  key={stop.id}
                  position={[stop.coordinates.lat, stop.coordinates.lng]}
                  icon={stopIcon}
                >
                  <Popup>
                    <div className="min-w-[180px] space-y-1 text-xs text-slate-800">
                      <strong className="text-sm text-slate-900">{stop.name}</strong>
                      <p className="text-[11px] text-slate-500">
                        Approximate town-centre location
                      </p>
                      <p className="font-semibold text-slate-700">
                        Demo Routes ({servingRoutes.length}):
                      </p>
                      <ul className="list-disc pl-4 text-[11px] text-slate-600">
                        {servingRoutes.map((r) => (
                          <li key={r.id}>{r.name}</li>
                        ))}
                      </ul>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {buses.map((bus) => (
              <BusMarker
                key={bus.id}
                bus={bus}
                gpsRecord={locationsByTripId[bus.id]}
                nowMs={nowMs}
                isSelected={selectedBus?.id === bus.id}
                onSelect={onSelectBus}
              />
            ))}
          </MapContainer>
        </div>
      </div>
    </MapErrorBoundary>
  );
}
