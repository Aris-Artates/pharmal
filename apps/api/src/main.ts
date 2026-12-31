import { createApp } from './app.js';
import { Database } from './database.js';
import { readEnv } from './env.js';

const env = readEnv();
const app = await createApp(env);
await app.get(Database).waitUntilReady();
await app.listen(env.port);
console.log(`API ready at http://localhost:${env.port}/api/cities`);
