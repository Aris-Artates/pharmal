/** The public demo runs without a server, on made-up pharmacies. */
export const isDemo = process.env.NEXT_PUBLIC_DEMO === '1';

/** Where the site lives on its host, such as "/pharmal" on GitHub Pages. next.config.ts sets it. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** The shopper app's web version. The demo build puts it next to this site, and `npm run dev` on its own port. */
export const webAppUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8081' : `${basePath}/app/`;

/** Where the public demo lives. */
export const siteUrl = 'https://aris-artates.github.io/pharmal/';
export const repositoryUrl = 'https://github.com/Aris-Artates/pharmal';
export const androidAppUrl = `${repositoryUrl}/releases/latest/download/pharmal.apk`;
