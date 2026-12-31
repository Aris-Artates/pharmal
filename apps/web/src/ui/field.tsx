import { useId, type ComponentProps } from 'react';

/** How every text box in the portal looks. */
export const inputLook =
  'w-full rounded-md border border-soft/50 bg-white px-3 py-2.5 placeholder:text-soft aria-invalid:border-red aria-invalid:outline-red';

export function Field({ label, hint, ...input }: ComponentProps<'input'> & { label: string; hint?: string }) {
  const hintId = useId();
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      <input {...input} aria-describedby={hint && hintId} className={inputLook} />
      {hint && (
        <span id={hintId} className="mt-1 block text-sm text-soft">
          {hint}
        </span>
      )}
    </label>
  );
}
