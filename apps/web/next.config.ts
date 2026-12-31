import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

// The live site is plain files with the API at the same address, so login cookies just work.
// `next dev` copies that by passing /api on to the API.
export default function config(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  // GitHub Pages serves the site from a folder, such as /pharmal.
  const basePath = process.env.SITE_BASE_PATH ?? '';
  return {
    ...(isDev
      ? { rewrites: async () => [{ source: '/api/:path*', destination: 'http://localhost:4000/api/:path*' }] }
      : { output: 'export', trailingSlash: true }), // every page is a folder with an index.html, which any host serves
    basePath,
    images: { unoptimized: true }, // resizing on request needs a server
    env: { NEXT_PUBLIC_BASE_PATH: basePath },
    transpilePackages: ['@pharmal/contracts', '@pharmal/demo', '@pharmal/map', '@pharmal/sample'],
    devIndicators: { position: 'bottom-right' }, // clear of the sign-out button
    // Otherwise `next dev` writes an AGENTS.md file here.
    agentRules: false,
    experimental: { agentUpgrade: false },
    turbopack: {
      rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
    },
  };
}
