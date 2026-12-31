import { spawn } from 'node:child_process';
import { copyFile, cp, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { medicineSlug } from '@pharmal/contracts';
import { createSampleData } from '@pharmal/sample';
import sharp from 'sharp';

// Builds the public demo into site/, ready for any host of plain files:
//   /          the landing page       (apps/web)
//   /portal/   the pharmacy portal    (apps/web)
//   /app/      the shopper app        (apps/mobile, web version)
// SITE_BASE_PATH is the folder it is served from. On GitHub Pages that is the name of the repository.

const basePath = process.env.SITE_BASE_PATH ?? '/pharmal';
const root = new URL('../', import.meta.url);

await Promise.all([
  run('apps/web', 'next/dist/bin/next', ['build'], { NEXT_PUBLIC_DEMO: '1' }),
  run('apps/mobile', 'expo/bin/cli', ['export', '--platform', 'web'], { EXPO_PUBLIC_DEMO: '1' }),
]);

const site = new URL('site/', root);
await rm(site, { recursive: true, force: true });
await cp(new URL('apps/web/out/', root), site, { recursive: true });
await cp(new URL('apps/mobile/dist/', root), new URL('app/', site), { recursive: true });

if (process.platform === 'win32') await fixNextFileNames();
await makeInstallable();

// The app is one page. A copy per medicine makes links to a medicine open there, not on a 404 page.
await mkdir(new URL('app/medicine/', site));
for (const medicine of createSampleData(Date.now()).medicines) {
  await copyFile(new URL('app/index.html', site), new URL(`app/medicine/${medicineSlug(medicine)}.html`, site));
}
console.log(`\nBuilt site/ for ${basePath}/. Look at it with: npm run site:serve`);

/** Lets phones and computers keep the app's web version on their home screen, with its own icon and window. */
async function makeInstallable(): Promise<void> {
  const app = new URL('app/', site);
  const { expo } = JSON.parse(await readFile(new URL('apps/mobile/app.json', root), 'utf8'));
  const color = expo.android.adaptiveIcon.backgroundColor;
  const icons = await Promise.all(
    [180, 192, 512].map(async (size) => {
      const name = `icon-${size}.png`;
      await sharp(fileURLToPath(new URL(`apps/mobile/${expo.icon}`, root)))
        .resize(size)
        .png({ palette: true })
        .toFile(fileURLToPath(new URL(name, app)));
      return { src: name, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any maskable' };
    }),
  );
  const manifest = {
    name: expo.name,
    short_name: expo.name,
    description: expo.description,
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: color,
    theme_color: color,
    icons,
  };
  await writeFile(new URL('manifest.json', app), JSON.stringify(manifest, null, 2));

  const page = new URL('index.html', app);
  const tags = [
    `<meta name="description" content="${expo.description}">`,
    `<meta name="theme-color" content="${color}">`,
    `<link rel="manifest" href="${basePath}/app/manifest.json">`,
    `<link rel="apple-touch-icon" href="${basePath}/app/icon-180.png">`,
  ];
  await writeFile(page, (await readFile(page, 'utf8')).replace('</head>', `${tags.join('')}</head>`));
}

/**
 * On Windows, Next.js 16.5 saves the parts of pages it loads ahead under the wrong names: the folder
 * __next.portal/ with inventory.txt in it, where the site asks for __next.portal.inventory.txt.
 */
async function fixNextFileNames(): Promise<void> {
  for (const file of await readdir(site, { recursive: true, withFileTypes: true })) {
    const path = join(file.parentPath, file.name);
    const start = path.indexOf(`${sep}__next.`) + 1;
    if (!file.isFile() || start === 0) continue;
    await rename(path, path.slice(0, start) + path.slice(start).replaceAll(sep, '.'));
  }
}

/** Runs an installed tool in one of the apps, and stops everything if it fails. */
function run(app: string, tool: string, args: string[], env: Record<string, string>): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL(`node_modules/${tool}`, root)), ...args], {
      cwd: new URL(`${app}/`, root),
      env: { ...process.env, ...env, SITE_BASE_PATH: basePath },
      stdio: 'inherit',
    });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${tool} failed in ${app}`))));
  });
}
