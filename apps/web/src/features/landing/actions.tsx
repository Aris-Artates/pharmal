import { androidAppUrl, webAppUrl } from '@/lib/site';
import { Icon } from '@/ui/icon';

// The main actions are whole blocks of a panel, not buttons that float in it.

/** The shape they share. */
export const block =
  'flex min-h-(--band) items-center justify-between gap-4 px-(--edge) py-4 text-(length:--lead) leading-tight font-bold text-balance -outline-offset-8';

/** The app file for Android, from the newest release on GitHub. */
export function AndroidDownload() {
  return (
    <a href={androidAppUrl} className={`${block} bg-mango text-ink outline-ink hover:bg-white`}>
      Download for Android
      <Icon name="download" />
    </a>
  );
}

/** The same app without installing anything. */
export function BrowserVersion() {
  return (
    <a href={webAppUrl} className={`${block} bg-green-dark text-white outline-white hover:bg-ink`}>
      Open it in your browser
      <Icon name="arrow" />
    </a>
  );
}
