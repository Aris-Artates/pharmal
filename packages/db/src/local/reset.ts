import { rmSync } from 'node:fs';
import { connect } from 'node:net';
import { DATA_DIR, PORT } from './config.ts';

const running = await new Promise<boolean>((resolve) => {
  const socket = connect(PORT, '127.0.0.1');
  socket.once('connect', () => (socket.destroy(), resolve(true)));
  socket.once('error', () => resolve(false));
});

if (running) {
  console.error('The database is running. Stop "npm run dev" first, then run this again.');
  process.exitCode = 1;
} else {
  rmSync(DATA_DIR, { recursive: true, force: true });
  console.log('Local database deleted. "npm run dev" creates a fresh one with sample data.');
}
