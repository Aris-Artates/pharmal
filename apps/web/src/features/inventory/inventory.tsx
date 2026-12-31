'use client';

import {
  ageInDays,
  explainError,
  formatAge,
  formatPack,
  formatUnitPrice,
  STALE_AFTER_DAYS,
  type Branch,
  type Listing,
  type Stock,
} from '@pharmal/contracts';
import { useState } from 'react';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { inputLook } from '@/ui/field';
import { LoadState } from '@/ui/load-state';
import { useToast } from '@/ui/toast';
import { useBranches } from '../branches/use-branches';
import { AddItemDialog } from './add-item-dialog';
import { PriceField } from './price-field';
import { matches } from './search';
import { useListings, useRemoveListing, useUpdateListing } from './use-listings';

const isStale = (listing: Listing) => ageInDays(listing.confirmedAt) > STALE_AFTER_DAYS;

const GROUPS = {
  all: { label: 'All items', includes: () => true },
  low: { label: 'Low stock', includes: (listing: Listing) => listing.stock === 'low' },
  out: { label: 'Out of stock', includes: (listing: Listing) => listing.stock === 'out' },
  old: { label: `Prices over ${STALE_AFTER_DAYS} days old`, includes: isStale },
};
type Group = keyof typeof GROUPS;

export function Inventory() {
  const branches = useBranches();
  const [branchId, setBranchId] = useState<string>();
  const branch =
    branches.data?.find((b) => b.id === branchId) ?? branches.data?.find((b) => b.listings > 0) ?? branches.data?.[0];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
        {branches.data && branches.data.length > 1 && (
          <label className="flex items-center gap-2.5">
            <span className="text-soft">Branch</span>
            <select
              value={branch?.id}
              onChange={(event) => setBranchId(event.target.value)}
              className="rounded-md border border-soft/50 bg-white py-2 pr-8 pl-3 font-semibold"
            >
              {branches.data.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!branches.data && <LoadState query={branches} label="Loading branches" />}
      {branches.data && !branch && <p className="mt-6">Add a branch first. Then you can list its medicines.</p>}
      {branch && <BranchInventory key={branch.id} branch={branch} />}
    </>
  );
}

function BranchInventory({ branch }: { branch: Branch }) {
  const listings = useListings(branch.id);
  const [search, setSearch] = useState('');
  // The items as they were when the group was picked, so a row you fix doesn't vanish under your cursor.
  const [group, setGroup] = useState<{ name: Group; ids: Set<string> }>();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Listing>();

  if (!listings.data) return <LoadState query={listings} label={`Loading ${branch.name}`} />;

  const shown = listings.data.filter((l) => (!group || group.ids.has(l.id)) && matches(search, l));
  return (
    <>
      {listings.data.length === 0 ? (
        <div className="mt-6 grid justify-items-start gap-4 rounded-lg border border-line bg-white p-6">
          <p>{branch.name} has no medicines listed yet.</p>
          <Button onClick={() => setAdding(true)}>Add an item</Button>
        </div>
      ) : (
        <>
          <Groups
            listings={listings.data}
            chosen={group?.name ?? 'all'}
            onChoose={(name) => {
              const ids = listings.data.filter(GROUPS[name].includes).map((l) => l.id);
              setGroup(name === 'all' ? undefined : { name, ids: new Set(ids) });
            }}
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a medicine or brand"
              aria-label="Find a medicine or brand"
              className={`${inputLook} min-w-0 flex-1 md:max-w-sm`}
            />
            <Button onClick={() => setAdding(true)}>Add an item</Button>
          </div>
          {shown.length === 0 ? (
            <p className="mt-6">
              {search.trim()
                ? `Nothing here matches “${search.trim()}”.`
                : `Nothing at ${branch.name} is in this group.`}
            </p>
          ) : (
            <ListingTable listings={shown} branch={branch} onRemove={setRemoving} />
          )}
        </>
      )}
      {adding && <AddItemDialog branch={branch} listings={listings.data} onClose={() => setAdding(false)} />}
      {removing && <RemoveDialog branch={branch} listing={removing} onClose={() => setRemoving(undefined)} />}
    </>
  );
}

function Groups({
  listings,
  chosen,
  onChoose,
}: {
  listings: Listing[];
  chosen: Group;
  onChoose: (group: Group) => void;
}) {
  return (
    <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-2">
      {(Object.keys(GROUPS) as Group[]).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === chosen}
          onClick={() => onChoose(name)}
          className="flex items-baseline gap-2 rounded-md border border-line bg-white px-3 py-1.5 hover:border-soft/50 aria-pressed:border-green aria-pressed:bg-green-tint"
        >
          <span>{GROUPS[name].label}</span>
          <span className="font-bold tabular-nums">{listings.filter(GROUPS[name].includes).length}</span>
        </button>
      ))}
    </div>
  );
}

interface ListingTableProps {
  listings: Listing[];
  branch: Branch;
  onRemove: (listing: Listing) => void;
}

// On phones each row becomes a small card. The roles keep it a table for screen readers either way.
/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */
function ListingTable({ listings, branch, onRemove }: ListingTableProps) {
  const heading = 'px-4 py-2.5 text-left text-sm font-semibold whitespace-nowrap text-soft';
  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-line bg-white">
      <table role="table" className="block w-full md:table">
        <thead role="rowgroup" className="border-b border-line max-md:sr-only">
          <tr role="row">
            <th role="columnheader" className={heading}>
              Medicine
            </th>
            <th role="columnheader" className={heading}>
              Product
            </th>
            <th role="columnheader" className={`${heading} md:text-right`}>
              Price
            </th>
            <th role="columnheader" className={heading}>
              Stock
            </th>
            <th role="columnheader" className={heading}>
              Price checked
            </th>
            <th role="columnheader" className={heading}>
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-line md:table-row-group">
          {listings.map((listing) => (
            <ListingRow key={listing.id} listing={listing} branch={branch} onRemove={() => onRemove(listing)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListingRow({ listing, branch, onRemove }: { listing: Listing; branch: Branch; onRemove: () => void }) {
  const name = listing.brandName ?? listing.medicine;
  const cell = 'md:px-4 md:py-2.5 md:align-middle';
  return (
    <tr role="row" className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 md:table-row">
      <td role="cell" className={cell}>
        <span className="block font-semibold">{listing.medicine}</span>
        <span className="text-soft">
          {listing.strength} {listing.form}
        </span>
      </td>
      <td role="cell" className={`${cell} max-md:order-3`}>
        <span className="block">{listing.brandName ?? 'Generic'}</span>
        <span className="whitespace-nowrap text-soft">{formatPack(listing.units, listing.unit)}</span>
      </td>
      <td role="cell" className={`${cell} text-right whitespace-nowrap tabular-nums md:min-w-46`}>
        <PriceField listing={listing} branchId={branch.id} currency={branch.currency} name={name} />
        <span className="mt-1 block text-sm text-soft">
          {formatUnitPrice(listing.unitPrice, branch.currency, listing.unit)}
        </span>
      </td>
      <td role="cell" className={`${cell} max-md:order-4 max-md:text-right`}>
        <StockField listing={listing} branchId={branch.id} name={name} />
      </td>
      <td role="cell" className={`${cell} max-md:order-5 max-md:text-sm`}>
        <PriceAge listing={listing} branchId={branch.id} name={name} />
      </td>
      <td role="cell" className={`${cell} text-right max-md:order-6 md:pl-0`}>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}, ${formatPack(listing.units, listing.unit)}`}
          title="Remove"
          className="inline-grid size-10 place-items-center rounded-md text-soft hover:bg-red-tint hover:text-red max-md:-mr-2.5"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5 fill-none stroke-current"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" />
          </svg>
        </button>
      </td>
    </tr>
  );
}

const STOCK: Record<Stock, { label: string; look: string }> = {
  in_stock: { label: 'In stock', look: 'bg-green-tint text-green-dark' },
  low: { label: 'Low', look: 'bg-amber-tint text-amber' },
  out: { label: 'Out', look: 'bg-red-tint text-red' },
};

function StockField({ listing, branchId, name }: { listing: Listing; branchId: string; name: string }) {
  const update = useUpdateListing(branchId, listing.id);
  const toast = useToast();
  return (
    <span className="inline-flex items-center gap-2">
      <select
        aria-label={`Stock of ${name}`}
        value={update.isPending ? update.variables.stock : listing.stock}
        onChange={(event) =>
          update.mutate(
            { stock: event.target.value as Stock },
            { onError: (error) => toast({ tone: 'error', message: `Stock not saved. ${explainError(error).title}` }) },
          )
        }
        className={`rounded-md py-2 pr-7 pl-2.5 font-semibold ${STOCK[listing.stock].look}`}
      >
        {Object.entries(STOCK).map(([value, { label }]) => (
          <option key={value} value={value} className="bg-white text-ink">
            {label}
          </option>
        ))}
      </select>
      {listing.quantity !== null && listing.quantity > 0 && (
        <span className="text-soft tabular-nums">{listing.quantity}</span>
      )}
    </span>
  );
}

/** How old the price is, and a way to say it still holds without typing it again. */
function PriceAge({ listing, branchId, name }: { listing: Listing; branchId: string; name: string }) {
  const update = useUpdateListing(branchId, listing.id);
  const toast = useToast();
  const stale = isStale(listing);
  return (
    <span className={`flex flex-wrap items-baseline gap-x-3 ${stale ? 'text-amber' : 'text-soft'}`}>
      <span className="whitespace-nowrap">
        <span className="md:hidden">Price checked </span>
        {formatAge(listing.confirmedAt)}
      </span>
      {stale && (
        <button
          type="button"
          disabled={update.isPending}
          aria-label={`The price of ${name} is still right`}
          onClick={() =>
            update.mutate(
              { price: listing.price },
              { onError: (error) => toast({ tone: 'error', message: `Not saved. ${explainError(error).title}` }) },
            )
          }
          className="font-semibold text-green underline underline-offset-4 hover:no-underline"
        >
          Still right
        </button>
      )}
    </span>
  );
}

function RemoveDialog({ branch, listing, onClose }: { branch: Branch; listing: Listing; onClose: () => void }) {
  const remove = useRemoveListing(branch.id);
  const toast = useToast();
  const name = listing.brandName ?? listing.medicine;
  return (
    <Dialog title={`Remove ${name}?`} onClose={onClose}>
      <p>
        {name} {listing.strength}, {formatPack(listing.units, listing.unit)}, will no longer be listed at {branch.name}.
        If it is only sold out, set its stock to Out instead and keep the price.
      </p>
      {remove.isError && (
        <p role="alert" className="mt-3 text-red">
          {explainError(remove.error).title}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-3">
        <Button look="quiet" onClick={onClose}>
          Keep it
        </Button>
        <Button
          look="danger"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(listing, {
              onSuccess: () => {
                toast({ message: `${name} is no longer listed at ${branch.name}.` });
                onClose();
              },
            })
          }
        >
          Remove
        </Button>
      </div>
    </Dialog>
  );
}
