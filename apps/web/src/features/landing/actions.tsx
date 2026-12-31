import { androidAppUrl, webAppUrl } from '@/lib/site';

const look = 'inline-flex min-h-13 items-center justify-center rounded-lg px-5 text-lg font-semibold';

/** The app file for Android, from the newest release on GitHub. */
export function AndroidDownload() {
  return (
    <a href={androidAppUrl} className={`${look} gap-2.5 bg-mango text-ink outline-white hover:bg-white`}>
      <svg
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
      </svg>
      Download for Android
    </a>
  );
}

/** The same app without installing anything. */
export function BrowserVersion({ onDark = true }: { onDark?: boolean }) {
  const colours = onDark
    ? 'text-white ring-white/70 outline-white hover:bg-white hover:text-green-dark'
    : 'text-green-dark ring-green hover:bg-green hover:text-white';
  return (
    <a href={webAppUrl} className={`${look} ring-2 ring-inset ${colours}`}>
      Open it in your browser
    </a>
  );
}
