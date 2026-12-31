import type { ComponentProps } from 'react';

const LOOKS = {
  solid: 'bg-green text-white hover:bg-green-dark',
  quiet: 'bg-green-tint text-green-dark hover:bg-line',
  danger: 'bg-red text-white hover:brightness-90',
};

export function Button({
  look = 'solid',
  className = '',
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof LOOKS }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-md px-4 py-2.5 font-semibold disabled:opacity-60 ${LOOKS[look]} ${className}`}
    />
  );
}
