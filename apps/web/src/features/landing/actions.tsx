import { androidAppUrl, webAppUrl } from '@/lib/site';

// The main actions are whole blocks of a panel, not buttons that float in it.

/** The shape they share. */
export const block =
  'flex min-h-(--band) items-center justify-between gap-4 px-(--edge) py-4 text-(length:--lead) leading-tight font-bold text-balance -outline-offset-8';

/** The app file for Android, from the newest release on GitHub. */
export function AndroidDownload() {
  return (
    <a href={androidAppUrl} className={`${block} bg-mango text-ink outline-ink hover:bg-white`}>
      Download for Android
      <Icon path="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
    </a>
  );
}

/** The same app without installing anything. */
export function BrowserVersion() {
  return (
    <a href={webAppUrl} className={`${block} bg-green-dark text-white outline-white hover:bg-ink`}>
      Open it in your browser
      <Arrow />
    </a>
  );
}

export function Arrow() {
  return <Icon path="M4 12h15M13 6l6 6-6 6" />;
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[1.25em] shrink-0 fill-none stroke-current"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}
