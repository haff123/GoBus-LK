import { useState } from 'react';
import { LOCATIONS } from '../data/busData';
import { TransitContext } from './transitContextValue';

export function TransitProvider({ children }) {
  const [demoMode] = useState(true);
  const [selectedCorridor] = useState('Eastern Province Corridor');

  const value = {
    demoMode,
    selectedCorridor,
    locations: LOCATIONS,
  };

  return (
    <TransitContext.Provider value={value}>{children}</TransitContext.Provider>
  );
}
