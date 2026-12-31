import type { Place } from './schemas.ts';

/** Metres along a round Earth. Within 0.6% of the database, which allows for the Earth's flattening. */
export function metresBetween(a: Place, b: Place): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_009 * Math.asin(Math.sqrt(h));
}
