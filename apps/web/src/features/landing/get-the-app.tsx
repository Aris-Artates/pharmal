import { siteUrl } from '@/lib/site';
import { AndroidDownload, BrowserVersion } from './actions';
import { QrCode } from './qr-code';

export function GetTheApp() {
  return (
    <section id="get" className="bg-white">
      <div className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-12 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:py-24">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">On Android</h2>
          <ol className="mt-4 mb-6 grid list-decimal gap-2.5 pl-6 text-lg marker:font-semibold marker:text-green">
            <li>Download the app and open the file.</li>
            <li>Android asks if your browser may install apps. Tap Settings and allow it.</li>
            <li>Go back and tap Install.</li>
          </ol>
          <AndroidDownload />
          <p className="mt-4 max-w-[46ch] text-soft">
            For Android 7 and later. It is not on Google Play, which is why Android asks. If yours won’t install it, the
            browser version does the same.
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-balance">On an iPhone or a computer</h2>
          <p className="mt-4 mb-6 max-w-[40ch] text-lg text-pretty">
            The same app runs in your browser. To keep it on a phone, choose “Add to Home Screen” in the browser’s menu.
          </p>
          <BrowserVersion onDark={false} />
        </div>
        <div className="max-md:hidden">
          <QrCode text={siteUrl} label="QR code that opens this page" className="size-44 rounded-lg" />
          <p className="mt-3 max-w-44 font-semibold">Scan it to open this page on your phone</p>
        </div>
      </div>
    </section>
  );
}
