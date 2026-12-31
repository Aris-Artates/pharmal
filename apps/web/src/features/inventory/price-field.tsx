'use client';

import { explainError, formatMoney, type Listing } from '@pharmal/contracts';
import { useId, useState, type KeyboardEvent } from 'react';
import { inputLook } from '@/ui/field';
import { useToast } from '@/ui/toast';
import { looksLikeSlip, parsePrice } from './price';
import { useUpdateListing } from './use-listings';

interface PriceFieldProps {
  listing: Listing;
  branchId: string;
  currency: string;
  /** What to call the item in messages. */
  name: string;
}

/** Type a price and press Enter to save it and go to the next one. Escape brings back the old price. */
export function PriceField({ listing, branchId, currency, name }: PriceFieldProps) {
  const update = useUpdateListing(branchId, listing.id);
  const toast = useToast();
  const [typed, setTyped] = useState<string>();
  const [unreadable, setUnreadable] = useState(false);
  const errorId = useId();

  function save() {
    if (typed === undefined) return;
    const before = listing.price;
    const price = parsePrice(typed);
    if (price === undefined) return setUnreadable(true);
    if (price === before) return setTyped(undefined);
    update.mutate(
      { price },
      {
        onSuccess: () => {
          setTyped(undefined);
          const [was, now] = [formatMoney(before, currency), formatMoney(price, currency)];
          const undo = { label: 'Undo', run: () => update.mutate({ price: before }) };
          toast(
            looksLikeSlip(before, price)
              ? { tone: 'warning', message: `${name} went from ${was} to ${now}. Is that right?`, action: undo }
              : { message: `${name} is now ${now}.`, action: undo },
          );
        },
        onError: (error) =>
          toast({
            tone: 'error',
            message: `${name} still costs ${formatMoney(before, currency)}. ${explainError(error).title}`,
          }),
      },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setTyped(undefined);
      setUnreadable(false);
    }
    if (event.key !== 'Enter') return;
    if (typed !== undefined && parsePrice(typed) === undefined) return setUnreadable(true);
    const fields = [...document.querySelectorAll<HTMLInputElement>('input[data-price]')];
    const next = fields[fields.indexOf(event.currentTarget) + 1];
    if (next) next.focus();
    else event.currentTarget.blur(); // leaving the field is what saves it
  }

  return (
    <>
      <div className="relative ml-auto w-28">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-soft">
          ₱
        </span>
        <input
          data-price
          inputMode="decimal"
          autoComplete="off"
          aria-label={`Price of ${name}`}
          aria-invalid={unreadable}
          aria-describedby={unreadable ? errorId : undefined}
          value={typed ?? listing.price.toFixed(2)}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            setTyped(event.target.value);
            setUnreadable(false);
          }}
          onBlur={save}
          onKeyDown={onKeyDown}
          className={`${inputLook} py-1.5 pr-2.5 pl-6 text-right font-semibold tabular-nums ${update.isPending ? 'opacity-60' : ''}`}
        />
      </div>
      {unreadable && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-red">
          Type a price like 12.50
        </p>
      )}
    </>
  );
}
