import { useContext } from 'react';
import { TransitContext } from '../context/transitContextValue';

export function useTransit() {
  const context = useContext(TransitContext);
  if (!context) {
    throw new Error('useTransit must be used within a TransitProvider');
  }
  return context;
}
