import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { formatTimeClock } from '../utils/transitEngine';
import { resolveBusLocation } from '../utils/locationFreshness';

function createBusDivIcon({ isSelected, isDelayed, isGpsActive, accuracyCategory }) {
  let bg = '#64748B'; // Grey: Driver-reported or simulated fallback
  if (isGpsActive) {
    bg = accuracyCategory === 'Poor' || isDelayed ? '#F59E0B' : '#059669';
  } else if (isDelayed) {
    bg = '#F59E0B';
  }

  const border = isSelected ? '3px solid #2563EB' : '2.5px solid #FFFFFF';
  const ring = isSelected
    ? '0 0 0 4px rgba(37, 99, 235, 0.30)'
    : '0 2px 8px rgba(15, 23, 42, 0.35)';

  return L.divIcon({
    className: 'gobus-marker-icon',
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${bg};border:${border};box-shadow:${ring};display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:800;font-size:10px;font-family:Inter,sans-serif;">${
      isGpsActive ? 'GPS' : 'BUS'
    }</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  });
}

export default function BusMarker({
  bus,
  gpsRecord,
  nowMs,
  isSelected,
  onSelect,
}) {
  const route = ROUTE_MAP[bus.routeId];
  if (!route) return null;

  const stopIdx = Math.min(
    Math.max(0, bus.currentStopIndex || 0),
    route.stopIds.length - 1
  );
  const currentStopId = route.stopIds[stopIdx];
  const currentStop = STOP_MAP[currentStopId];
  const resolved = resolveBusLocation(bus, gpsRecord, currentStop?.coordinates, nowMs);

  if (resolved.latitude === null || resolved.longitude === null) {
    return null;
  }

  const nextStopId = route.stopIds[stopIdx + 1];
  const nextStopName = nextStopId
    ? STOP_MAP[nextStopId]?.name || nextStopId
    : 'Final Destination';

  const isDelayed = (bus.delayMinutes || 0) > 0;
  const icon = createBusDivIcon({
    isSelected,
    isDelayed,
    isGpsActive: resolved.isGpsActive,
    accuracyCategory: resolved.accuracyCategory,
  });

  // Apply slight deterministic offset only for non-GPS stop-based markers
  const offsetIndex = bus.id.charCodeAt(bus.id.length - 1) % 5;
  const lat = resolved.isGpsActive
    ? resolved.latitude
    : resolved.latitude + (offsetIndex - 2) * 0.0012;
  const lng = resolved.isGpsActive
    ? resolved.longitude
    : resolved.longitude + (offsetIndex - 2) * 0.0012;

  return (
    <Marker
      position={[lat, lng]}
      icon={icon}
      eventHandlers={{
        click: () => onSelect?.(bus.id),
      }}
    >
      <Popup>
        <div className="min-w-[230px] space-y-1.5 text-xs text-slate-800">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
            <strong className="text-sm text-slate-900">{bus.name}</strong>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
              {bus.registrationNumber}
            </span>
          </div>
          <p>
            <strong>Location Source:</strong> {resolved.sourceLabel}
          </p>
          {resolved.isGpsActive && (
            <p>
              <strong>GPS Freshness:</strong> {resolved.freshness.status} (
              {resolved.freshness.ageSeconds}s ago) •{' '}
              <strong>Accuracy:</strong>{' '}
              {resolved.accuracyMeters
                ? `~${Math.round(resolved.accuracyMeters)}m`
                : 'Unknown'}
            </p>
          )}
          <p>
            <strong>Route:</strong> {route.name}
          </p>
          <p>
            <strong>Driver-Reported Stop:</strong> {currentStop?.name || currentStopId}
          </p>
          <p>
            <strong>Next Stop:</strong> {nextStopName}
          </p>
          <p>
            <strong>Delay:</strong>{' '}
            {isDelayed ? `+${bus.delayMinutes} min` : 'On Time (0 min)'} •{' '}
            <strong>Crowd:</strong> {bus.crowdLevel}
          </p>
          <p className="text-[11px] text-slate-500">
            Status: {bus.status} • Updated {formatTimeClock(bus.lastUpdated)}
          </p>
        </div>
      </Popup>
    </Marker>
  );
}
