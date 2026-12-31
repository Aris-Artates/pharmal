import 'maplibre-gl/dist/maplibre-gl.css';
import { LngLatBounds, Map as MapView, Marker, NavigationControl } from 'maplibre-gl';
import './pins.css';

// The map that the shopper app and the portal share. Browser code only: the phone app shows it in a web view.

export { MapView, Marker };

interface Place {
  lat: number;
  lng: number;
}

/** Free OpenStreetMap tiles that need no key. The map shows the credits they ask for. */
const STYLE = 'https://tiles.openfreemap.org/styles/bright';

/** Old or locked-down browsers can't draw maps. Offer something else there. */
export function canShowMaps(): boolean {
  const canvas = document.createElement('canvas');
  const drawing = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
  drawing?.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few at a time
  return drawing !== null;
}

export function createMap(container: HTMLElement, { lat, lng }: Place, zoom: number): MapView {
  const map = new MapView({
    container,
    style: STYLE,
    center: [lng, lat],
    zoom,
    maxZoom: 18,
    attributionControl: { compact: true },
    // Turning and tilting the map only confuses people who want to find a shop.
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  return map;
}

/** Moves the map so that every place is in view. */
export function showAll(map: MapView, places: Place[]): void {
  if (places.length === 0) return;
  const bounds = new LngLatBounds();
  for (const { lat, lng } of places) bounds.extend([lng, lat]);
  map.fitBounds(bounds, { padding: { top: 72, bottom: 40, left: 56, right: 56 }, maxZoom: 15, animate: false });
}

/** A label with a point under it, such as a price at a pharmacy. */
export function labelPin(label: string, description: string, onPick: () => void): HTMLButtonElement {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'pharmal-pin';
  pin.textContent = label;
  pin.setAttribute('aria-label', description);
  pin.addEventListener('click', (event) => {
    event.stopPropagation();
    onPick();
  });
  return pin;
}

/** The blue dot that shows where the shopper is. */
export function hereDot(): HTMLDivElement {
  const dot = document.createElement('div');
  dot.className = 'pharmal-here';
  dot.role = 'img';
  dot.ariaLabel = 'You are here';
  return dot;
}

const PHARMACY_PIN = `<svg viewBox="0 0 32 32" width="48" height="48" aria-hidden="true">
  <path fill="#0a6b4a" stroke="#fff" d="M16 31S27.5 20.6 27.5 12.5a11.5 11.5 0 1 0-23 0C4.5 20.6 16 31 16 31Z"/>
  <path fill="#fff" d="M13.7 6h4.6v4.2h4.2v4.6h-4.2V19h-4.6v-4.2H9.5v-4.6h4.2Z"/>
</svg>`;

/** One pin that people put on the map with a click and fine-tune by dragging. */
export function placeablePin(map: MapView, onPlace: (place: Place) => void) {
  const element = document.createElement('div');
  element.className = 'pharmal-placeable';
  element.innerHTML = PHARMACY_PIN;
  const marker = new Marker({ element, anchor: 'bottom', draggable: true });
  map.on('click', (event) => onPlace(toPlace(event.lngLat)));
  marker.on('dragend', () => onPlace(toPlace(marker.getLngLat())));
  return {
    show(place: Place | null): void {
      if (place) marker.setLngLat([place.lng, place.lat]).addTo(map);
      else marker.remove();
    },
  };
}

/** The middle of the map, for people who move the map and not a mouse. */
export const middleOf = (map: MapView): Place => toPlace(map.getCenter());

/** Six decimals are about ten centimetres. */
const toPlace = ({ lat, lng }: Place): Place => ({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
