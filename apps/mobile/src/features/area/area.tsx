import { metresBetween, type City, type Place } from '@pharmal/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { findPlace } from '@/lib/location';

/** Where to search: a city, or wherever the phone is. */
export interface Area extends Place {
  /** Follows the word "near". */
  name: string;
  isHere: boolean;
}

interface AreaContextValue {
  /** Undefined until the cities have loaded, and when there are none. */
  area: Area | undefined;
  cities: UseQueryResult<City[]>;
  chooseCity: (name: string) => void;
  /** Resolves to what went wrong, in words for the shopper. */
  chooseHere: () => Promise<string | undefined>;
}

const AreaContext = createContext<AreaContextValue | null>(null);

export function useArea(): AreaContextValue {
  const value = use(AreaContext);
  if (!value) throw new Error('useArea needs an AreaProvider above it');
  return value;
}

export function AreaProvider({ children }: { children: ReactNode }) {
  const cities = useQuery({ queryKey: ['cities'], queryFn: api.cities });
  const [choice, setChoice] = useState<{ city: string } | { here: Place }>();
  const loaded = cities.data;

  // Someone who allowed location before should not have to press the button again.
  useEffect(() => {
    if (!loaded) return;
    void findPlace({ ask: false }).then((here) => {
      if (typeof here === 'object' && hasPharmacies(here, loaded)) setChoice((current) => current ?? { here });
    });
  }, [loaded]);

  async function chooseHere() {
    const here = await findPlace({ ask: true });
    if (here === 'denied') return 'PharmaL may not see your location. Allow it in your settings, or choose a city.';
    if (here === 'unavailable') return 'Your location could not be found. Turn it on and try again, or choose a city.';
    if (!hasPharmacies(here, loaded ?? []))
      return 'No pharmacy near you has joined PharmaL yet. Choose a city instead.';
    setChoice({ here });
    return undefined;
  }

  return (
    <AreaContext
      value={{ area: toArea(choice, loaded), cities, chooseCity: (city) => setChoice({ city }), chooseHere }}
    >
      {children}
    </AreaContext>
  );
}

/** Until the shopper chooses, the city with the most branches. */
function toArea(choice: { city: string } | { here: Place } | undefined, cities: City[] | undefined): Area | undefined {
  if (choice && 'here' in choice) return { ...choice.here, name: 'you', isHere: true };
  const city = cities?.find(({ name }) => name === choice?.city) ?? cities?.[0];
  return city && { name: city.name, lat: city.lat, lng: city.lng, isHere: false };
}

const hasPharmacies = (here: Place, cities: City[]) => cities.some((city) => metresBetween(here, city) < 30_000);
