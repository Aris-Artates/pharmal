import type { Offer, ProductKind } from '@pharmal/contracts';

export interface Filters {
  sort: 'nearest' | 'cheapest';
  kind: ProductKind | undefined;
  radiusKm: number;
  maxUnitPrice: number | undefined;
  pharmacyId: string | undefined;
}

export const DISTANCES = [2, 5, 10, 15];

export const NO_FILTERS: Filters = {
  sort: 'nearest',
  kind: undefined,
  radiusKm: 15,
  maxUnitPrice: undefined,
  pharmacyId: undefined,
};

/** How many filters are on. Sorting hides nothing, so it does not count. */
export function countFilters({ kind, radiusKm, maxUnitPrice, pharmacyId }: Filters): number {
  return [kind, radiusKm !== NO_FILTERS.radiusKm, maxUnitPrice, pharmacyId].filter(Boolean).length;
}

const ROUND = [1, 1.1, 1.25, 1.3, 1.4, 1.5, 1.6, 1.75, 2, 2.25, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10];

/** Round prices that split these offers into useful groups, such as ₱5, ₱6 and ₱9. */
export function priceSteps(unitPrices: number[], chosen?: number): number[] {
  const sorted = [...unitPrices].sort((a, b) => a - b);
  const highest = sorted.at(-1);
  const steps = new Set<number>(chosen === undefined ? [] : [chosen]);
  if (highest !== undefined) {
    for (const share of [0.25, 0.5, 0.75]) {
      const step = roundUp(sorted[Math.round((sorted.length - 1) * share)]!);
      if (step < highest) steps.add(step); // a step that hides nothing is no filter
    }
  }
  return [...steps].sort((a, b) => a - b);
}

function roundUp(price: number): number {
  const size = 10 ** Math.floor(Math.log10(price));
  const step = ROUND.find((round) => round * size >= price - 1e-9)!;
  return Number((step * size).toPrecision(3));
}

/** The pharmacies behind these offers, by name. */
export function pharmaciesIn(offers: Offer[]): { id: string; name: string }[] {
  const names = new Map(offers.map((offer) => [offer.pharmacyId, offer.pharmacy]));
  return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}
