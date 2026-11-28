import { useContext } from 'react';
import { BusContext } from '../context/busContextValue';

export function useBus() {
  const context = useContext(BusContext);
  if (!context) {
    throw new Error('useBus must be used within a BusProvider');
  }
  return context;
}

