'use client';

import { resetDemo } from '@/lib/api';
import { basePath, isDemo, webAppUrl } from '@/lib/site';

/** Tells visitors that nothing here is real, and where to see their changes as a shopper would. */
export function DemoStrip() {
  if (!isDemo) return null;
  function startOver() {
    resetDemo();
    window.location.assign(`${basePath}/portal/sign-in/`);
  }
  const link = 'font-semibold underline underline-offset-4 outline-white hover:no-underline';
  return (
    <aside
      aria-label="About this demo"
      className="flex flex-wrap items-baseline gap-x-6 gap-y-1 bg-ink px-(--edge) py-2.5 text-sm text-white xl:col-start-2"
    >
      <p className="grow">Demo with made-up pharmacies. Your changes stay in this browser.</p>
      <a href={webAppUrl} target="_blank" className={link}>
        See them in the shopper app
      </a>
      <button type="button" onClick={startOver} className={link}>
        Start over
      </button>
    </aside>
  );
}
