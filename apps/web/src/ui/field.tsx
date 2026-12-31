import { useId, type ComponentProps } from 'react';

/** A box as wide as its panel, with its label inside. */
export function Field({ label, ...input }: ComponentProps<'input'> & { label: string }) {
  const id = useId();
  return (
    <div className="relative border-b-2 border-ink bg-white">
      <label htmlFor={id} className="pointer-events-none absolute top-2.5 left-(--edge) text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        {...input}
        className="block h-18 w-full bg-transparent px-(--edge) pt-6 text-lg -outline-offset-3 placeholder:text-soft"
      />
    </div>
  );
}
