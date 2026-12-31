import { create } from 'qrcode';

/** Drawn while the site is built, so visitors download no code for it. */
export function QrCode({ text, label, className }: { text: string; label: string; className: string }) {
  const { modules } = create(text, { errorCorrectionLevel: 'M' });
  const { size } = modules;
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (modules.get(y, x)) path += `M${x} ${y}h1v1h-1z`;
  }
  return (
    // Scanners need an empty edge around the code, so leave some.
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={className}>
      <path d={path} className="fill-ink" shapeRendering="crispEdges" />
    </svg>
  );
}
