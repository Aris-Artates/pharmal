'use dom';

import type { Place } from '@pharmal/contracts';
import { canShowMaps, createMap, hereDot, labelPin, Marker, showAll, type MapView } from '@pharmal/map';
import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

export interface MapPin extends Place {
  id: string;
  label: string;
  description: string;
}

interface OfferMapProps {
  pins: MapPin[];
  centre: Place;
  /** Whether to mark the centre as the shopper's own place. */
  isHere: boolean;
  selected: string | undefined;
  onSelect: (id: string) => Promise<void>;
  onFail: () => Promise<void>;
  dom?: DOMProps;
}

/** The map is a web library, so phones show this file in a web view ("use dom"). Props travel as JSON. */
export default function OfferMap({ pins, centre, isHere, selected, onSelect, onFail }: OfferMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapView>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const select = useRef(onSelect);
  const fail = useRef(onFail);
  const { lat, lng } = centre;

  useEffect(() => {
    select.current = onSelect;
    fail.current = onFail;
  });

  useEffect(() => {
    if (canShowMaps()) map.current = createMap(container.current!, { lat, lng }, 12);
    else void fail.current();
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [lat, lng]);

  // The parent makes a new list on every change, so compare what is in it.
  const drawn = JSON.stringify(pins);
  useEffect(() => {
    const view = map.current;
    if (!view) return;
    const places = JSON.parse(drawn) as MapPin[];
    const markers = places.map((pin) => {
      const element = labelPin(pin.label, pin.description, () => void select.current(pin.id));
      buttons.current.set(pin.id, element);
      return new Marker({ element, anchor: 'bottom', offset: [0, -7] }).setLngLat([pin.lng, pin.lat]).addTo(view);
    });
    if (isHere) markers.push(new Marker({ element: hereDot() }).setLngLat([lng, lat]).addTo(view));
    showAll(view, isHere ? [...places, { lat, lng }] : places);
    const drawnButtons = buttons.current;
    return () => {
      for (const marker of markers) marker.remove();
      drawnButtons.clear();
    };
  }, [drawn, isHere, lat, lng]);

  useEffect(() => {
    for (const [id, button] of buttons.current) button.setAttribute('aria-pressed', String(id === selected));
  }, [drawn, isHere, lat, lng, selected]);

  return <div ref={container} style={{ position: 'absolute', inset: 0 }} />;
}
