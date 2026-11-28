/**
 * Repository boundary for GoBus LK 2.0.
 * Phase 06 uses LocalTransitRepository; Phase 08 will swap/sync with Supabase.
 */
export function createTransitRepository(adapter) {
  return {
    loadBuses: () => adapter.loadBuses(),
    saveBuses: (buses) => adapter.saveBuses(buses),
    getBusById: (buses, busId) => adapter.getBusById(buses, busId),
    subscribe: (onExternalBuses) => adapter.subscribe(onExternalBuses),
  };
}

