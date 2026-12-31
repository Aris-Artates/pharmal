/** A map pin holding a pharmacy cross. The same drawing is in app/icon.svg and the mobile app. */
export function Logo({ onDark = false, className = 'text-xl' }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.4em] font-bold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="size-[1.4em]" aria-hidden="true">
        <path
          className={onDark ? 'fill-white' : 'fill-green'}
          d="M16 31S27.5 20.6 27.5 12.5a11.5 11.5 0 1 0-23 0C4.5 20.6 16 31 16 31Z"
        />
        <path
          className={onDark ? 'fill-green' : 'fill-white'}
          d="M13.7 6h4.6v4.2h4.2v4.6h-4.2V19h-4.6v-4.2H9.5v-4.6h4.2Z"
        />
      </svg>
      PharmaL
    </span>
  );
}
