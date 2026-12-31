import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type CDPSession, type Locator, type Page } from '@playwright/test';

// Films the real app and portal, with a camera that zooms to whatever is being used. Nothing is recorded
// live: time inside the page stands still while each frame is drawn, so every move is smooth.
//
// Run it after `npm run site:build`, while `npm run site:serve` runs, with ffmpeg installed (or its path in
// FFMPEG):  node scripts/film/film.ts
// Add --draft for a quick, rougher film that stays in parts/.

const isDraft = process.argv.includes('--draft');
const FPS = isDraft ? 15 : 60;
const PIXELS = isDraft ? 1 : 2; // per CSS pixel
const FRAME = { width: 540, height: 675 };
const CAMERAS = 5; // browsers filming a part each, at the same time

const site = 'http://localhost:4173/pharmal/';
const here = new URL('./', import.meta.url);
const parts = new URL('parts/', here);
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';

interface Spot {
  x: number;
  y: number;
}
/** What the camera sees: its middle, and how wide a piece of the set. A narrower piece is a closer view. */
interface View extends Spot {
  width: number;
}
interface Move<T> {
  from: T;
  to: T;
  start: number;
  length: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Starts and stops gently. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The smoothest way from one view to another: over a long distance the camera pulls back, travels, and
 * comes in again. After "Smooth and efficient zooming and panning" by Van Wijk and Nuij, 2003.
 */
function between(a: View, b: View, t: number): View {
  const bend = 1.25;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), width: a.width * (b.width / a.width) ** t };
  const part = (sign: 1 | -1, width: number) =>
    (b.width ** 2 - a.width ** 2 + sign * bend ** 4 * distance ** 2) / (2 * width * bend ** 2 * distance);
  const r = (value: number) => Math.log(Math.sqrt(value ** 2 + 1) - value);
  const [r0, r1] = [r(part(1, a.width)), r(part(-1, b.width))];
  const s = t * (r1 - r0);
  const along = (a.width / (bend ** 2 * distance)) * (Math.cosh(r0) * Math.tanh(s + r0) - Math.sinh(r0));
  return { x: a.x + along * dx, y: a.y + along * dy, width: (a.width * Math.cosh(r0)) / Math.cosh(s + r0) };
}

/** One browser going through the whole story. It films only the frames from `first` up to `last`. */
class Film {
  time = 0;
  frame = 0;
  private readonly page: Page;
  private readonly tools: CDPSession;
  private readonly onFrame: (png: Buffer) => Promise<void>;
  private readonly first: number;
  private readonly last: number;
  private camera: Move<View>;
  private readonly pointers = {
    finger: { place: still<Spot>({ x: 330, y: 900 }), shown: still(0) },
    mouse: { place: still<Spot>({ x: 1500, y: 640 }), shown: still(0) },
  };
  private press = -1000;
  private drop = still(0);
  private captions: { text: string; start: number }[] = [];
  /** When each caption starts and the film ends, which only the first run-through finds out. */
  readonly plan: number[];

  constructor(options: {
    page: Page;
    tools: CDPSession;
    view: View;
    plan: number[];
    first: number;
    last: number;
    onFrame: (png: Buffer) => Promise<void>;
  }) {
    this.page = options.page;
    this.tools = options.tools;
    this.camera = still(options.view);
    this.plan = options.plan;
    this.first = options.first;
    this.last = options.last;
    this.onFrame = options.onFrame;
  }

  get captionStarts(): number[] {
    return this.captions.map(({ start }) => start);
  }

  caption(text: string): void {
    this.captions.push({ text, start: this.time });
  }

  look(view: View, length = 1000): void {
    this.camera = { from: this.view(), to: view, start: this.time, length };
  }

  point(name: 'finger' | 'mouse', to: Spot, length = 700): void {
    const pointer = this.pointers[name];
    pointer.place = { from: at(pointer.place, this.time, mixSpots), to, start: this.time, length };
    if (pointer.shown.to === 0) pointer.shown = { from: 0, to: 1, start: this.time, length: 200 };
  }

  putAway(name: 'finger' | 'mouse'): void {
    this.pointers[name].shown = { from: 1, to: 0, start: this.time, length: 200 };
  }

  movePhone(from: number, to: number, length: number): void {
    this.drop = { from, to, start: this.time, length };
  }

  /** Presses down, does what the press does, and lets go. */
  async tap(action: () => Promise<unknown>): Promise<void> {
    this.press = this.time;
    await this.play(130);
    await action();
    await pause(60);
    await this.play(170);
  }

  /** Lets the film run on. */
  async play(length: number): Promise<void> {
    const end = this.time + length;
    while (this.time < end) {
      const next = ((this.frame + 1) * 1000) / FPS;
      await this.page.clock.runFor(Math.round(next) - Math.round(this.time));
      this.time = next;
      if (this.frame >= this.first && this.frame < this.last) {
        await this.page.evaluate((moment) => (window as unknown as Stage).show(moment), this.moment());
        const { data } = await this.tools.send('Page.captureScreenshot', {
          format: 'png',
          clip: { x: 0, y: 0, ...FRAME, scale: PIXELS },
          optimizeForSpeed: true,
        });
        await this.onFrame(Buffer.from(data, 'base64'));
      }
      this.frame++;
    }
  }

  private view(): View {
    return at(this.camera, this.time, between);
  }

  private moment() {
    const { time } = this;
    const current = this.captions.findLastIndex(({ start }) => start <= time);
    const { text, start } = this.captions[current] ?? { text: '', start: 0 };
    const ends = this.plan[current + 1] ?? Infinity;
    const pressed = Math.sin(Math.PI * clamp((time - this.press) / 300));
    const pointer = (name: 'finger' | 'mouse') => ({
      ...at(this.pointers[name].place, time, mixSpots),
      opacity: at(this.pointers[name].shown, time, mix),
      pressed,
    });
    return {
      time,
      camera: this.view(),
      finger: pointer('finger'),
      mouse: pointer('mouse'),
      steps: this.plan.length - 1,
      step: current + clamp((time - start) / (ends - start)),
      text,
      // The old caption leaves upwards in a blink, and the new one settles in.
      textLift: Math.max(1 - easeOut(clamp((time - start) / 350)), clamp((time - ends + 150) / 150)),
      phoneDrop: at(this.drop, time, mix),
    };
  }
}

interface Stage {
  show(moment: unknown): void;
}

function still<T>(value: T): Move<T> {
  return { from: value, to: value, start: 0, length: 1 };
}

function at<T>(move: Move<T>, time: number, blend: (a: T, b: T, t: number) => T): T {
  return blend(move.from, move.to, easeInOut(clamp((time - move.start) / move.length)));
}

const mixSpots = (a: Spot, b: Spot, t: number): Spot => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

/** Real time, for the page to finish work that its own clock doesn't cover. */
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Where the app and the portal sit on the set. */
const APP = { x: 12, y: 52 };
const PORTAL = { x: 710, y: 116 };

async function boxOf(target: Locator, origin: Spot) {
  await untilShown(target);
  const { x, y, width, height } = await target.first().evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: box.x, y: box.y, width: box.width, height: box.height };
  });
  return { x: origin.x + x + width / 2, y: origin.y + y + height / 2, width, height };
}

/** Waits for something to appear. The page's clock has to run for that, while the film stands still. */
async function untilShown(target: Locator): Promise<void> {
  for (let tries = 0; !(await target.first().isVisible()); tries++) {
    if (tries > 200) throw new Error(`Waited in vain for ${target}`);
    await target.page().clock.runFor(10);
    await pause(20);
  }
}

const click = (target: Locator) => target.first().evaluate((element) => (element as HTMLElement).click());

/** The story. Every camera plays all of it, so each one ends up in the same place at the same time. */
async function tell(film: Film, page: Page): Promise<void> {
  const app = page.frameLocator('#app');
  const portal = page.frameLocator('#portal');
  const wholePhone: View = { x: 207, y: 434, width: 860 };

  film.caption('Search by brand or generic');
  film.movePhone(1100, 0, 900);
  await film.play(700);
  const search = app.getByRole('searchbox');
  film.look({ x: 207, y: 330, width: 440 }, 1100);
  film.point('finger', await boxOf(search, APP), 900);
  await film.play(1000);
  await film.tap(() => search.evaluate((element) => (element as HTMLElement).focus()));
  film.point('finger', { x: 330, y: 470 }, 500);
  for (const letter of 'biogesic') {
    await page.keyboard.type(letter);
    await film.play(105);
  }
  await film.play(700);
  const found = app.getByRole('link', { name: 'Paracetamol 500 mg tablet' });
  film.point('finger', await boxOf(found, APP), 500);
  await film.play(650);
  await film.tap(async () => {
    await click(found);
    await untilShown(app.getByText('7 pharmacies have it near Manila'));
  });

  film.caption('See who has it, and the price');
  film.point('finger', { x: 350, y: 760 }, 900);
  film.look({ x: 207, y: 470, width: 480 }, 900);
  await film.play(1000);
  const price = await boxOf(app.getByText('₱12.50', { exact: true }), APP);
  film.look({ x: 207, y: price.y + 52, width: 392 }, 1000);
  await film.play(1900);

  film.caption('Filter by type, price or distance');
  const filters = app.getByRole('button', { name: 'Filters' });
  film.point('finger', await boxOf(filters, APP), 800);
  film.look({ x: 207, y: 520, width: 520 }, 900);
  await film.play(900);
  await film.tap(() => click(filters));
  film.look({ x: 207, y: 592, width: 536 }, 900);
  await film.play(500);
  for (const name of ['Generic', '2 km']) {
    const choice = app.getByRole('radio', { name, exact: true });
    film.point('finger', await boxOf(choice, APP), 500);
    await film.play(600);
    await film.tap(() => click(choice));
  }
  await film.play(300);
  const done = app.getByRole('button', { name: 'Show 4 pharmacies' });
  film.point('finger', await boxOf(done, APP), 500);
  await film.play(650);
  await film.tap(() => click(done));

  film.caption('Compare them on the map');
  film.look({ x: 207, y: 560, width: 640 }, 900);
  const map = app.getByRole('radio', { name: 'Map' });
  film.point('finger', await boxOf(map, APP), 700);
  await film.play(850);
  await film.tap(async () => {
    await click(map);
    await untilMapIsDrawn(page);
  });
  film.look({ x: 207, y: 440, width: 450 }, 1100);
  await film.play(900);
  const pin = app.getByRole('button', { name: /^Makatigbas Pharmacy, Ermita/ });
  film.point('finger', await boxOf(pin, APP), 700);
  await film.play(800);
  await film.tap(() => click(pin));
  film.point('finger', { x: 340, y: 800 }, 700);
  film.look({ x: 207, y: 590, width: 450 }, 900);
  await film.play(1700);
  film.putAway('finger');

  film.caption('Pharmacies set their own prices');
  const field = portal.getByRole('textbox', { name: 'Price of Paracetamol' }).last();
  const fieldBox = await boxOf(field, PORTAL);
  film.look({ x: 1110, y: 440, width: 880 }, 1800);
  await film.play(2300);
  // From the medicine's name to its price.
  const name = await boxOf(portal.getByText('Paracetamol', { exact: true }), PORTAL);
  const [left, right] = [name.x - name.width / 2, fieldBox.x + fieldBox.width / 2];
  film.look({ x: (left + right) / 2, y: fieldBox.y + 30, width: right - left + 64 }, 1100);
  film.point('mouse', { x: fieldBox.x - 20, y: fieldBox.y }, 1100);
  await film.play(1250);
  await film.tap(() => field.evaluate((element) => (element as HTMLElement).focus()));
  film.point('mouse', { x: fieldBox.x + 20, y: fieldBox.y + 90 }, 700);
  film.look({ x: fieldBox.x - 40, y: fieldBox.y + 24, width: 400 }, 1000);
  await film.play(500);
  for (const letter of '11.50') {
    await page.keyboard.type(letter);
    await film.play(130);
  }
  await film.play(350);
  await page.keyboard.press('Enter');
  await pause(60);
  await film.play(200);
  // The message along the bottom, with the new price still in view.
  await untilShown(portal.getByText('Paracetamol is now ₱11.50.'));
  film.look({ x: (left + right) / 2, y: 540, width: right - left + 64 }, 1000);
  await film.play(1900);
  film.putAway('mouse');

  film.caption('Shoppers see the change right away');
  film.look({ x: 207, y: 590, width: 450 }, 1900);
  await film.play(900);
  // What coming back to the app does.
  await app.locator('body').evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await pause(60);
  await film.play(2700);
  film.look(wholePhone, 1000);
  await film.play(900);
  film.movePhone(0, 1100, 800);
  await film.play(800);
}

/** The map loads and draws in its own time, so the story waits for it. */
async function untilMapIsDrawn(page: Page): Promise<void> {
  for (let quiet = 0; quiet < 12; quiet++) {
    const before = downloads.count;
    await page.clock.runFor(16);
    await pause(40);
    if (downloads.count !== before || downloads.open > 0) quiet = 0;
  }
}

/** Map files, fetched once and shared by all the cameras. */
const downloads = { count: 0, open: 0, files: new Map<string, Promise<{ body: Buffer; type: string }>>() };

async function download(url: string): Promise<{ body: Buffer; type: string }> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return {
    body: Buffer.from(await response.arrayBuffer()),
    type: response.headers.get('content-type') ?? 'application/octet-stream',
  };
}

async function run(plan: number[], first: number, last: number, onFrame: (png: Buffer) => Promise<void>) {
  const context = await browser.newContext({
    baseURL: site,
    viewport: FRAME,
    deviceScaleFactor: PIXELS,
    locale: 'en-PH',
  });
  context.setDefaultTimeout(8000);
  await context.route('https://tiles.openfreemap.org/**', async (route) => {
    const url = route.request().url();
    downloads.count++;
    downloads.open++;
    if (!downloads.files.has(url)) downloads.files.set(url, download(url));
    const { body, type } = await downloads.files.get(url)!;
    downloads.open--;
    await route.fulfill({ body, contentType: type, headers: { 'access-control-allow-origin': '*' } });
  });
  await context.route('**/film-stage', async (route) =>
    route.fulfill({ body: await readFile(new URL('stage.html', here)), contentType: 'text/html' }),
  );
  const fonts = { 'film-font': 'AtkinsonHyperlegibleNext-700', 'film-headline': 'PharmaLHeadline' };
  for (const [name, file] of Object.entries(fonts)) {
    await context.route(`**/${name}.ttf`, async (route) =>
      route.fulfill({ path: fileURLToPath(new URL(`../../apps/mobile/assets/fonts/${file}.ttf`, here)) }),
    );
  }
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error('Error in the page:', error.message));
  await page.clock.install();
  await page.goto('film-stage');

  // Off camera: sign in to the portal, and find the row to change.
  const [app, portal] = [page.frameLocator('#app'), page.frameLocator('#portal')];
  await page.evaluate(() => {
    document.querySelector<HTMLIFrameElement>('#portal')!.src = 'portal/sign-in/';
    document.querySelector<HTMLIFrameElement>('#app')!.src = 'app/';
  });
  await click(portal.getByRole('button', { name: 'Makatigbas Pharmacy' }));
  await portal.getByLabel('Branch').selectOption('Ermita');
  await portal.getByRole('searchbox').fill('generic paracetamol 500');
  await app.getByRole('searchbox').waitFor();
  // The set has its own note that everything is made up, and a blinking cursor would flicker.
  for (const frame of [app, portal]) {
    await frame.locator('head').evaluate((head) => {
      const css = '[role=banner], aside { display: none !important } * { caret-color: transparent !important }';
      head.append(Object.assign(document.createElement('style'), { textContent: css }));
    });
  }
  await page.evaluate(() =>
    Promise.all(['700 16px Atkinson', '32px Headline'].map((font) => document.fonts.load(font))),
  );
  await page.clock.pauseAt(Date.now() + 60_000);

  const tools = await context.newCDPSession(page);
  const film = new Film({ page, tools, view: { x: 207, y: 434, width: 860 }, plan, first, last, onFrame });
  await tell(film, page);
  await context.close();
  return [...film.captionStarts, film.time];
}

async function encode(args: string[], frames?: (write: (png: Buffer) => Promise<void>) => Promise<void>) {
  const process = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  const done = once(process, 'exit');
  await frames?.(async (png) => {
    if (!process.stdin.write(png)) await once(process.stdin, 'drain');
  });
  process.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error(`ffmpeg failed: ${args.join(' ')}`);
}

const path = (name: string, folder = parts) => fileURLToPath(new URL(name, folder));

const browser = await chromium.launch({ channel: 'chrome' });
await rm(parts, { recursive: true, force: true });
await mkdir(parts);

// Without filming, the story takes seconds. That gives the length of each step, and what to film where.
const plan = await run([0, 1], 0, 0, async () => {});
const length = Math.round((plan.at(-1)! * FPS) / 1000);
console.log(`${(length / FPS).toFixed(1)} seconds, ${length} frames`);

const size = Math.ceil(length / CAMERAS);
const names = Array.from({ length: CAMERAS }, (_, i) => `${i}.mkv`);
await Promise.all(
  names.map((name, i) =>
    encode(
      ['-f', 'image2pipe', '-framerate', `${FPS}`, '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', path(name)], // prettier-ignore
      async (write) => void (await run(plan, i * size, Math.min(length, (i + 1) * size), write)),
    ),
  ),
);
await browser.close();
await writeFile(path('list.txt'), names.map((name) => `file '${name}'`).join('\n'));
await encode(['-f', 'concat', '-i', path('list.txt'), '-c', 'copy', path('film.mkv')]);
if (isDraft) {
  console.log('Look at scripts/film/parts/film.mkv');
} else {
  const website = new URL('../../apps/web/public/film/', here);
  const film = ['-i', path('film.mkv')];
  const arrival = '0.75'; // GitHub shows some visitors only the GIF's first picture, so it starts with the phone in view
  const readme = '[0][1]concat,fps=12,scale=400:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle'; // prettier-ignore
  await Promise.all([
    encode([...film, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path('how-it-works.mp4', website)]), // prettier-ignore
    encode(['-ss', '16.5', ...film, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', path('how-it-works.webp', website)]), // prettier-ignore
    encode(['-ss', arrival, ...film, '-t', arrival, ...film, '-filter_complex', readme, path('../../docs/how-it-works.gif', here)]), // prettier-ignore
  ]);
  await rm(parts, { recursive: true });
}
