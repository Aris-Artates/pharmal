import { siteUrl } from '@/lib/site';
import { AndroidDownload, BrowserVersion } from './actions';
import { QrCode } from './qr-code';
import { Question } from './question';

const STEPS = [
  'Download the app and open the file.',
  'Android asks if your browser may install apps. Tap Settings and allow it.',
  'Go back and tap Install.',
];

export function GetTheApp() {
  return (
    <section
      id="get"
      className="grid bg-white md:grid-cols-[4fr_3fr] lg:grid-cols-[4fr_3fr_5fr] lg:grid-rows-[auto_1fr]"
    >
      <div className="p-(--edge) md:col-span-2">
        <Question meaning="How do I install it?">
          Paano <span className="whitespace-nowrap">i-install?</span>
        </Question>
      </div>

      <div className="flex flex-col">
        <div className="px-(--edge) pb-(--edge)">
          <h3 className="pb-4 text-(length:--lead) font-bold">Android</h3>
          <ol>
            {STEPS.map((step, i) => (
              <li
                key={step}
                className="flex items-center gap-5 border-t-2 border-ink py-4 text-(length:--copy) text-pretty"
              >
                <span
                  aria-hidden
                  className="w-[0.6em] shrink-0 font-display text-[calc(var(--lead)*2.6)] leading-[0.8] text-green"
                >
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="border-t-2 border-ink pt-4 text-[calc(var(--copy)*0.9)] text-soft">
            For Android 7 and later. It is not on Google Play, which is why Android asks.
          </p>
        </div>
        <div className="mt-auto grid">
          <AndroidDownload />
        </div>
      </div>

      <div className="flex flex-col">
        <div className="px-(--edge) pb-(--edge) max-md:pt-(--edge)">
          <h3 className="pb-4 text-(length:--lead) font-bold">iPhone or computer</h3>
          <p className="border-t-2 border-ink pt-4 text-(length:--copy) text-pretty">
            The same app runs in your browser. To keep it on a phone, choose “Add to Home Screen” in the browser’s menu.
          </p>
        </div>
        <div className="mt-auto grid">
          <BrowserVersion />
        </div>
      </div>

      <div className="flex flex-col justify-between gap-8 bg-green-tint p-(--edge) max-lg:hidden lg:col-start-3 lg:row-span-2 lg:row-start-1">
        <QrCode text={siteUrl} label="QR code that opens this page" className="w-full" />
        <p className="text-(length:--lead) font-bold">Scan it to open this page on your phone</p>
      </div>
    </section>
  );
}
