'use client';

import type { Place } from '@pharmal/contracts';
import { canShowMaps, createMap, middleOf, placeablePin, type MapView } from '@pharmal/map';
import { useEffect, useRef, useState } from 'react';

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

  if (!works) {
    return (
      <p className="flex-1 bg-ground px-(--edge) py-8 text-red">
        This browser can’t show the map. Try another one, or a phone.
      </p>
    );
  }
  const helper =
    'min-h-13 px-(--edge) py-2 text-left leading-tight font-semibold text-white -outline-offset-6 outline-white hover:bg-green-dark';
  return (
    <>
      <div ref={container} className="min-h-64 flex-1 bg-ground" />
      {problem && (
        <p role="alert" className="bg-amber px-(--edge) py-3 text-white">
          {problem}
        </p>
      )}
      <div className="flex bg-ink *:grow">
        <button type="button" className={helper} onClick={useMyLocation}>
          Use my location
        </button>
        <button
          type="button"
          className={helper}
          onClick={() => view.current && place.current(middleOf(view.current.map))}
        >
          Pin the middle of the map
        </button>
      </div>
    </>
  );
}
