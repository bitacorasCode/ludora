import type { RefObject } from 'react';

import type { DealFlight } from '../hooks/use-deal-animation';
import { DealtCardFlight } from './dealt-card-flight';

type DealFlightsProps = {
  flights: readonly DealFlight[];
  /** The element holding the deal source and the seats. */
  tableRef: RefObject<HTMLElement | null>;
  onArrive: (index: number) => void;
};

/** Every card currently in the air during a deal. */
export function DealFlights({ flights, tableRef, onArrive }: DealFlightsProps) {
  return flights.map((flight) => (
    <DealtCardFlight key={flight.index} index={flight.index} memberId={flight.memberId}
      tableRef={tableRef} onArrive={onArrive} />
  ));
}
