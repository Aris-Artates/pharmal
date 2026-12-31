import { createClient, type Client } from '@pharmal/contracts';
import { browserStorage, createDemoClient } from '@pharmal/demo';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** The public demo runs without a server, on made-up pharmacies. */
export const isDemo = process.env.EXPO_PUBLIC_DEMO === '1';

/**
 * Live builds set EXPO_PUBLIC_API_URL. In development the API runs on the computer that served this
 * app, so a phone on the same Wi-Fi finds it too.
 */
function apiUrl(): string {
  const live = process.env.EXPO_PUBLIC_API_URL;
  if (live !== undefined) return live;
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:4000`;
}

export const api: Client = isDemo
  ? createDemoClient(Platform.OS === 'web' ? browserStorage() : undefined)
  : createClient(apiUrl());
