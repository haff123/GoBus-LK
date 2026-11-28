// Clearly labelled sample bus data for GoBus LK (Eastern Province Corridor)

export const LOCATIONS = [
  { id: 'Akkaraipattu', name: 'Akkaraipattu', subtitle: 'Main Bus Terminal' },
  { id: 'Oluvil', name: 'Oluvil', subtitle: 'SEUSL Campus & Junction' },
  { id: 'Sainthamaruthu', name: 'Sainthamaruthu', subtitle: 'Town Clock Tower' },
  { id: 'Kalmunai', name: 'Kalmunai', subtitle: 'Central Bus Stand' },
  { id: 'Sammanthurai', name: 'Sammanthurai', subtitle: 'Town Bus Stand' },
  { id: 'Batticaloa', name: 'Batticaloa', subtitle: 'Central Terminal' },
];

// Approximate travel time (minutes) and fare (LKR) between adjacent stops
const SEGMENT_METRICS = {
  'Akkaraipattu->Oluvil': { minutes: 15, fare: 55 },
  'Oluvil->Akkaraipattu': { minutes: 15, fare: 55 },
  'Oluvil->Sainthamaruthu': { minutes: 12, fare: 45 },
  'Sainthamaruthu->Oluvil': { minutes: 12, fare: 45 },
  'Sainthamaruthu->Kalmunai': { minutes: 8, fare: 35 },
  'Kalmunai->Sainthamaruthu': { minutes: 8, fare: 35 },
  'Kalmunai->Sammanthurai': { minutes: 18, fare: 65 },
  'Sammanthurai->Kalmunai': { minutes: 18, fare: 65 },
  'Kalmunai->Batticaloa': { minutes: 65, fare: 190 },
  'Batticaloa->Kalmunai': { minutes: 65, fare: 190 },
  'Sammanthurai->Batticaloa': { minutes: 78, fare: 230 },
  'Batticaloa->Sammanthurai': { minutes: 78, fare: 230 },
  'Sammanthurai->Akkaraipattu': { minutes: 28, fare: 95 },
  'Akkaraipattu->Sammanthurai': { minutes: 28, fare: 95 },
};

export const SAMPLE_BUSES = [
  {
    id: 'bus-98-01',
    busNumber: 'EP-4582',
    routeCode: 'Route 98',
    routeName: 'Akkaraipattu — Batticaloa',
    operator: 'SLTB Express',
    serviceType: 'Normal',
    stops: ['Akkaraipattu', 'Oluvil', 'Sainthamaruthu', 'Kalmunai', 'Batticaloa'],
    arrivalMinutes: 5,
    speedMultiplier: 1.0,
    fareMultiplier: 1.0,
    crowdLevel: 'Low',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Approaching Oluvil Junction',
    isSample: true,
  },
  {
    id: 'bus-98-02',
    busNumber: 'NB-7714',
    routeCode: 'Route 98-E',
    routeName: 'Akkaraipattu — Batticaloa (Semi-Luxury)',
    operator: 'Eastern Metro',
    serviceType: 'Semi-Luxury',
    stops: ['Akkaraipattu', 'Oluvil', 'Sainthamaruthu', 'Kalmunai', 'Batticaloa'],
    arrivalMinutes: 14,
    speedMultiplier: 0.88,
    fareMultiplier: 1.25,
    crowdLevel: 'Moderate',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Departed Akkaraipattu Terminal',
    isSample: true,
  },
  {
    id: 'bus-98-03',
    busNumber: 'EP-2190',
    routeCode: 'Route 98',
    routeName: 'Akkaraipattu — Batticaloa',
    operator: 'Private',
    serviceType: 'Normal',
    stops: ['Akkaraipattu', 'Oluvil', 'Sainthamaruthu', 'Kalmunai', 'Batticaloa'],
    arrivalMinutes: 26,
    speedMultiplier: 1.05,
    fareMultiplier: 1.0,
    crowdLevel: 'High',
    status: 'Delayed',
    delayMinutes: 9,
    currentLocation: 'Delayed near Addalaichenai',
    isSample: true,
  },
  {
    id: 'bus-98-04',
    busNumber: 'EP-8831',
    routeCode: 'Route 98',
    routeName: 'Batticaloa — Akkaraipattu',
    operator: 'SLTB',
    serviceType: 'Normal',
    stops: ['Batticaloa', 'Kalmunai', 'Sainthamaruthu', 'Oluvil', 'Akkaraipattu'],
    arrivalMinutes: 7,
    speedMultiplier: 1.0,
    fareMultiplier: 1.0,
    crowdLevel: 'Moderate',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Passing Kaluwanchikudy',
    isSample: true,
  },
  {
    id: 'bus-98-05',
    busNumber: 'NC-5509',
    routeCode: 'Route 98-E',
    routeName: 'Batticaloa — Akkaraipattu (A/C)',
    operator: 'Lanka Express',
    serviceType: 'A/C Luxury',
    stops: ['Batticaloa', 'Kalmunai', 'Sainthamaruthu', 'Oluvil', 'Akkaraipattu'],
    arrivalMinutes: 19,
    speedMultiplier: 0.85,
    fareMultiplier: 1.45,
    crowdLevel: 'Low',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Batticaloa Central Stand',
    isSample: true,
  },
  {
    id: 'bus-214-01',
    busNumber: 'EP-3410',
    routeCode: 'Route 214',
    routeName: 'Sammanthurai — Kalmunai — Batticaloa',
    operator: 'SLTB',
    serviceType: 'Normal',
    stops: ['Sammanthurai', 'Kalmunai', 'Batticaloa'],
    arrivalMinutes: 9,
    speedMultiplier: 1.0,
    fareMultiplier: 1.0,
    crowdLevel: 'Low',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Sammanthurai Town Stand',
    isSample: true,
  },
  {
    id: 'bus-214-02',
    busNumber: 'EP-6021',
    routeCode: 'Route 214',
    routeName: 'Batticaloa — Kalmunai — Sammanthurai',
    operator: 'Private',
    serviceType: 'Normal',
    stops: ['Batticaloa', 'Kalmunai', 'Sammanthurai'],
    arrivalMinutes: 16,
    speedMultiplier: 1.08,
    fareMultiplier: 1.0,
    crowdLevel: 'High',
    status: 'Delayed',
    delayMinutes: 12,
    currentLocation: 'Heavy traffic near Kallady Bridge',
    isSample: true,
  },
  {
    id: 'bus-312-01',
    busNumber: 'EP-1944',
    routeCode: 'Route 312',
    routeName: 'Kalmunai — Oluvil — Akkaraipattu',
    operator: 'SEUSL Shuttle',
    serviceType: 'Normal',
    stops: ['Kalmunai', 'Sainthamaruthu', 'Oluvil', 'Akkaraipattu'],
    arrivalMinutes: 4,
    speedMultiplier: 0.95,
    fareMultiplier: 1.0,
    crowdLevel: 'Moderate',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Kalmunai Central Stand',
    isSample: true,
  },
  {
    id: 'bus-312-02',
    busNumber: 'EP-7422',
    routeCode: 'Route 312',
    routeName: 'Akkaraipattu — Sammanthurai',
    operator: 'SLTB',
    serviceType: 'Normal',
    stops: ['Akkaraipattu', 'Sammanthurai'],
    arrivalMinutes: 11,
    speedMultiplier: 1.0,
    fareMultiplier: 1.0,
    crowdLevel: 'Low',
    status: 'On Time',
    delayMinutes: 0,
    currentLocation: 'Akkaraipattu Main Stand',
    isSample: true,
  },
  {
    id: 'bus-312-03',
    busNumber: 'EP-7429',
    routeCode: 'Route 312',
    routeName: 'Sammanthurai — Akkaraipattu',
    operator: 'Private',
    serviceType: 'Normal',
    stops: ['Sammanthurai', 'Akkaraipattu'],
    arrivalMinutes: 22,
    speedMultiplier: 1.05,
    fareMultiplier: 1.0,
    crowdLevel: 'Moderate',
    status: 'Delayed',
    delayMinutes: 6,
    currentLocation: 'Malwaththa Junction',
    isSample: true,
  },
];

/**
 * Finds all matching buses for a journey from `from` to `to` and computes
 * segment-specific travel duration, estimated LKR fare, and a recommendation score.
 */
export function findMatchingBuses(buses, from, to) {
  if (!from || !to || from === to) return [];

  const matches = [];

  for (const bus of buses) {
    const fromIdx = bus.stops.indexOf(from);
    const toIdx = bus.stops.indexOf(to);

    if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) {
      continue;
    }

    let totalMinutes = 0;
    let totalFare = 0;

    for (let i = fromIdx; i < toIdx; i++) {
      const key = `${bus.stops[i]}->${bus.stops[i + 1]}`;
      const metric = SEGMENT_METRICS[key] || { minutes: 18, fare: 60 };
      totalMinutes += metric.minutes;
      totalFare += metric.fare;
    }

    const estimatedDuration = Math.max(8, Math.round(totalMinutes * bus.speedMultiplier));
    // Round fare to nearest 5 LKR for realistic Sri Lankan bus ticketing
    const estimatedFare = Math.max(30, Math.round((totalFare * bus.fareMultiplier) / 5) * 5);

    // Recommendation score: lower is better
    const statusPenalty = bus.status === 'On Time' ? 0 : 25 + bus.delayMinutes;
    const crowdPenalty = bus.crowdLevel === 'Low' ? 0 : bus.crowdLevel === 'Moderate' ? 8 : 18;
    const score = bus.arrivalMinutes + estimatedDuration * 0.25 + statusPenalty + crowdPenalty;

    matches.push({
      ...bus,
      from,
      to,
      intermediateStops: bus.stops.slice(fromIdx + 1, toIdx),
      estimatedDuration,
      estimatedFare,
      score,
    });
  }

  matches.sort((a, b) => a.score - b.score);

  if (matches.length > 0) {
    matches[0].isRecommended = true;
  }

  return matches;
}

