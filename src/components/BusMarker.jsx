import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { ROUTE_MAP, STOP_MAP } from '../data/busData';
import { formatTimeClock } from '../utils/transitEngine';

function createBusDivIcon({ isSelected, isDelayed }) {
  const bg = isSelected ? '#2563EB' : isDelayed ? '#F59E0B' : '#059669';
  const ring = isSelected
    ? '0 0 0 4px rgba(37, 99, 235, 0.28)'
    : '0 2px 8px rgba(15, 23, 42, 0.35)';

  return L.divIcon({
    className: 'gobus-marker-icon',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:${bg};border:2.5px solid #FFFFFF;box-shadow:${ring};display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:800;font-size:11px;font-family:Inter,sans-serif;">BUS</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

export default function BusMarker({ bus, isSelected, onSelect }) {
  const route = ROUTE_MAP[bus.routeId];
  if (!route) return null;

  const stopIdx = Math.min(
    Math.max(0, bus.currentStopIndex || 0),
    route.stopIds.length - 1
  );
  const currentStopId = route.stopIds[stopIdx];
  const currentStop = STOP_MAP[currentStopId];
  const coords = currentStop?.coordinates;

  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
    return null;
  }

  const nextStopId = route.stopIds[stopIdx + 1];
  const nextStopName = nextStopId
    ? STOP_MAP[nextStopId]?.name || nextStopId
    : 'Final Destination';

  const isDelayed = (bus.delayMinutes || 0) > 0;
  const icon = createBusDivIcon({ isSelected, isDelayed });

  // Slight deterministic offset when multiple buses share a stop so markers don't overlap identically
  const offsetIndex = bus.id.charCodeAt(bus.id.length - 1) % 5;
  const lat = coords.lat + (offsetIndex - 2) * 0.0012;
  const lng = coords.lng + (offsetIndex - 2) * 0.0012;

  return (
    <Marker
      position={[lat, lng]}
      icon={icon}
      eventHandlers={{
        click: () => onSelect?.(bus.id),
      }}
    >
      <Popup>
        <div className="min-w-[220px] space-y-1.5 text-xs text-slate-800">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
            <strong className="text-sm text-slate-900">{bus.name}</strong>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
              {bus.registrationNumber}
            </span>
          </div>
          <p>
            <strong>Type:</strong> {bus.type} • <strong>Status:</strong> {bus.status}
          </p>
          <p>
            <strong>Route:</strong> {route.name}
          </p>
          <p>
            <strong>Driver-Reported Stop:</strong> {currentStop.name}
          </p>
          <p>
            <strong>Next Stop:</strong> {nextStopName}
          </p>
          <p>
            <strong>Delay:</strong>{' '}
            {isDelayed ? `+${bus.delayMinutes} min` : 'On Time (0 min)'}
          </p>
          <p>
            <strong>Crowd Level:</strong> {bus.crowdLevel}
          </p>
          <p className="text-[11px] text-slate-500">
            Last updated: {formatTimeClock(bus.lastUpdated)} • Simulated location
          </p>
        </div>
      </Popup>
    </Marker>
  );
}

