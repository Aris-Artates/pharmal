import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Makes the key that signs the Android app, and hands it to GitHub's builds as two encrypted secrets:
//   node scripts/android-key.ts
// Run it in the project folder. It needs Java and GitHub's command line, signed in. Run again, it hands over
// the same key.
//
// Keep a copy of .local/android-key/ somewhere safe. A phone only takes an update that has the same key as
// the app it already has, and GitHub never shows a secret again.

const folder = new URL('../.local/android-key/', import.meta.url);
const keystore = new URL('pharmal.keystore', folder);
const password = new URL('password.txt', folder);

if (!existsSync(keystore)) {
  await mkdir(folder, { recursive: true });
  const secret = randomBytes(24).toString('base64url');
  await writeFile(password, secret);
  const wishes =
    '-genkeypair -alias pharmal -dname CN=PharmaL -keyalg RSA -keysize 4096 -validity 20000 -storetype PKCS12';
  execFileSync(
    findKeytool(),
    [...wishes.split(' '), '-storepass:env', 'SECRET', '-keystore', fileURLToPath(keystore)],
    { env: { ...process.env, SECRET: secret }, stdio: ['ignore', 'ignore', 'inherit'] },
  );
}

handOver('ANDROID_KEYSTORE', (await readFile(keystore)).toString('base64'));
handOver('ANDROID_KEYSTORE_PASSWORD', await readFile(password, 'utf8'));
console.log(`GitHub now signs the app with your own key. Keep a copy of ${fileURLToPath(folder)}`);

/** It comes with Java, but often off the PATH. */
function findKeytool(): string {
  const { stderr } = spawnSync('java', ['-XshowSettings:properties', '-version'], { encoding: 'utf8' });
  const home = /java\.home = (.+)/.exec(stderr ?? '')?.[1]?.trim();
  if (!home) throw new Error('Install Java first.');
  return join(home, 'bin', 'keytool');
}

function handOver(name: string, value: string): void {
  execFileSync('gh', ['secret', 'set', name], {
    input: value,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}
