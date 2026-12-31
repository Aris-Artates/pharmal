import { createClient, type Client } from '@pharmal/contracts';
import { browserStorage, createDemoClient } from '@pharmal/demo';
import { isDemo } from './site';

const demoStorage = browserStorage();

export const api: Client = isDemo ? createDemoClient(demoStorage) : createClient('');

/** Puts the demo's pharmacies back as they were, and signs out. */
export const resetDemo = () => demoStorage.write('{}');
