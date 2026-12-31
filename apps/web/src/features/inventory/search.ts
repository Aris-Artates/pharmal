import type { Product } from '@pharmal/contracts';

type Searchable = Pick<Product, 'medicine' | 'brandName' | 'strength' | 'form'>;

/** Whether every word typed is somewhere in the item, so "biogesic 500" and "generic syrup" both work. */
export function matches(typed: string, { medicine, brandName, strength, form }: Searchable): boolean {
  const text = `${medicine} ${brandName ?? 'generic'} ${strength} ${form}`.toLowerCase();
  return typed
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
