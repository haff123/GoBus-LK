import { Circle } from 'react-leaflet';
import { isValidAccuracy, isValidCoordinates } from '../utils/gpsValidation';

export default function LocationAccuracyCircle({ resolvedLocation }) {
  if (
    !resolvedLocation ||
    !resolvedLocation.isGpsActive ||
    !isValidCoordinates(resolvedLocation.latitude, resolvedLocation.longitude) ||
    !isValidAccuracy(resolvedLocation.accuracyMeters) ||
    resolvedLocation.accuracyMeters > 500
  ) {
    return null;
  }

  return (
    <Circle
      center={[resolvedLocation.latitude, resolvedLocation.longitude]}
      radius={resolvedLocation.accuracyMeters}
      pathOptions={{
        color: resolvedLocation.accuracyCategory === 'Poor' ? '#F59E0B' : '#059669',
        fillColor:
          resolvedLocation.accuracyCategory === 'Poor' ? '#F59E0B' : '#059669',
        fillOpacity: 0.14,
        weight: 1.5,
      }}
    />
  );
}

