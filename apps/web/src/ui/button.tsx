import type { ComponentProps } from 'react';

const LOOKS = {
  solid: 'bg-green text-white outline-white hover:bg-green-dark',
  ink: 'bg-ink text-white outline-white hover:bg-green-dark',
  quiet: 'bg-green-tint text-green-dark outline-green hover:bg-line',
  danger: 'bg-red text-white outline-white hover:bg-ink',
};

/** A block of the panel it is in, up to the edges. The panel decides how wide it is. */
export function Button({
  look = 'solid',
  className = '',
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof LOOKS }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex min-h-16 items-center gap-3 px-(--edge) py-3 text-left text-lg leading-tight font-bold -outline-offset-6 disabled:opacity-60 ${LOOKS[look]} ${className}`}
    />
  );
}
