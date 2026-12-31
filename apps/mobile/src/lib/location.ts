import type { Place } from '@pharmal/contracts';
import {
  Accuracy,
  getCurrentPositionAsync,
  getForegroundPermissionsAsync,
  getLastKnownPositionAsync,
  PermissionStatus,
  requestForegroundPermissionsAsync,
} from 'expo-location';

const RECENT = 5 * 60 * 1000;
const GIVE_UP_AFTER = 15 * 1000;

/** Where the phone is, or why it did not say. With `ask` off, nobody sees a permission question. */
export async function findPlace({ ask }: { ask: boolean }): Promise<Place | 'denied' | 'unavailable'> {
  try {
    const permission = await (ask ? requestForegroundPermissionsAsync() : getForegroundPermissionsAsync());
    if (!permission.granted) return permission.status === PermissionStatus.DENIED ? 'denied' : 'unavailable';
    const position =
      (await getLastKnownPositionAsync({ maxAge: RECENT })) ??
      (await Promise.race([getCurrentPositionAsync({ accuracy: Accuracy.Balanced }), giveUp()]));
    return { lat: position.coords.latitude, lng: position.coords.longitude };
  } catch {
    return 'unavailable'; // location is switched off, or the browser has none
  }
}

const giveUp = () =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error('No location in time')), GIVE_UP_AFTER));
