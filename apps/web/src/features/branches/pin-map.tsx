'use client';

import type { Place } from '@pharmal/contracts';
import { canShowMaps, createMap, middleOf, placeablePin, type MapView } from '@pharmal/map';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/ui/button';

interface PinMapProps {
  pin: Place | null;
  /** Where to look while there is no pin. */
  start: Place & { zoom: number };
  onPlace: (pin: Place) => void;
}

/** Loaded only when it is needed, because the map library is large. */
export default function PinMap({ pin, start, onPlace }: PinMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<{ map: MapView; marker: ReturnType<typeof placeablePin> }>(null);
  const first = useRef({ centre: pin ?? start, zoom: pin ? 16 : start.zoom });
  const place = useRef(onPlace);
  const [works] = useState(canShowMaps);
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    place.current = onPlace;
  });

  useEffect(() => {
    if (!works) return;
    const map = createMap(container.current!, first.current.centre, first.current.zoom);
    view.current = { map, marker: placeablePin(map, (picked) => place.current(picked)) };
    return () => {
      view.current?.map.remove();
      view.current = null;
    };
  }, [works]);

  useEffect(() => view.current?.marker.show(pin), [pin]);

  // Follows the city being typed, until there is a pin to stay with.
  const { lat, lng, zoom } = start;
  const hasPin = pin !== null;
  useEffect(() => {
    if (!hasPin) view.current?.map.jumpTo({ center: [lng, lat], zoom });
  }, [hasPin, lat, lng, zoom]);

  function useMyLocation() {
    setProblem(undefined);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude };
        view.current?.map.jumpTo({ center: [here.lng, here.lat], zoom: 17 });
        place.current(here);
      },
      () => setProblem('Your location could not be found. Click the map to place the pin.'),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  if (!works) return <p className="text-red">This browser can’t show the map. Try another one, or a phone.</p>;
  return (
    <div>
      <div ref={container} className="h-64 overflow-hidden rounded-md border border-line bg-ground" />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button look="quiet" className="py-1.5 text-sm" onClick={useMyLocation}>
          Use my location
        </Button>
        <Button
          look="quiet"
          className="py-1.5 text-sm"
          onClick={() => view.current && place.current(middleOf(view.current.map))}
        >
          Pin the middle of the map
        </Button>
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-red">
          {problem}
        </p>
      )}
    </div>
  );
}
