'use client';

import {
  ageInDays,
  explainError,
  formatAge,
  formatPack,
  STALE_AFTER_DAYS,
  type Branch,
  type Listing,
  type Stock,
} from '@pharmal/contracts';
import { useState } from 'react';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Icon } from '@/ui/icon';
import { LoadState } from '@/ui/load-state';
import { PanelHeader } from '@/ui/panel-header';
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
      <PanelHeader title="Inventory">
        {branches.data && branches.data.length > 1 && (
          <label className="relative min-w-36 bg-green text-white max-sm:grow sm:min-w-64">
            <span className="pointer-events-none absolute top-3 left-(--edge) text-sm font-semibold">Branch</span>
            <select
              value={branch?.id}
              onChange={(event) => setBranchId(event.target.value)}
              className="size-full min-h-18 appearance-none bg-transparent pt-6 pr-14 pl-(--edge) font-display text-[1.75rem] -outline-offset-6 outline-white hover:bg-green-dark"
            >
              {branches.data.map((b) => (
                <option key={b.id} value={b.id} className="bg-white font-sans text-base text-ink">
                  {b.name}
                </option>
              ))}
            </select>
            <Icon name="down" className="pointer-events-none absolute top-1/2 right-5 size-6 -translate-y-1/2" />
          </label>
        )}
      </PanelHeader>
      {!branches.data && <LoadState query={branches} label="Loading branches" />}
      {branches.data && !branch && (
        <p className="px-(--edge) py-8 text-lg">Add a branch first. Then you can list its medicines.</p>
      )}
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
        <div className="bg-white">
          <p className="px-(--edge) py-8 text-lg">{branch.name} has no medicines listed yet.</p>
          <AddButton onClick={() => setAdding(true)} />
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
          <div className="sticky top-0 z-1 flex border-b-2 border-ink bg-white">
            <span className="relative min-w-0 grow">
              <Icon name="search" className="absolute top-1/2 left-(--edge) size-6 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a medicine or brand"
                aria-label="Find a medicine or brand"
                className="size-full min-h-16 bg-transparent pr-3 pl-[calc(var(--edge)+2.25rem)] text-lg -outline-offset-3 placeholder:text-soft"
              />
            </span>
            <AddButton onClick={() => setAdding(true)} />
          </div>
          {shown.length === 0 ? (
            <p className="px-(--edge) py-8 text-lg">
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

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <Button look="ink" onClick={onClick} className="shrink-0 justify-between sm:min-w-64">
      Add an item
      <Icon name="plus" className="size-[1.25em] max-sm:hidden" />
    </Button>
  );
}

/** The chosen group is a tab of the list below it. */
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
    <div role="group" aria-label="Show" className="grid grid-cols-4 bg-mango">
      {(Object.keys(GROUPS) as Group[]).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === chosen}
          onClick={() => onChoose(name)}
          className="flex gap-x-3 gap-y-1 border-t-2 border-ink px-3 py-2.5 text-left leading-tight font-semibold -outline-offset-6 outline-ink first:pl-(--edge) hover:bg-cream aria-pressed:bg-white max-lg:flex-col max-lg:text-sm lg:items-center lg:px-(--edge)"
        >
          <span className="font-display text-[2rem] leading-[0.9] lg:text-[2.5rem]">
            {listings.filter(GROUPS[name].includes).length}
          </span>
          {GROUPS[name].label}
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

// On phones each row becomes a block of its own. The roles keep it a table for screen readers either way.
/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */
function ListingTable({ listings, branch, onRemove }: ListingTableProps) {
  const heading = 'px-4 py-2.5 text-left text-sm font-semibold whitespace-nowrap';
  return (
    <table role="table" className="block w-full bg-white lg:table">
      <thead role="rowgroup" className="max-lg:sr-only">
        <tr role="row">
          <th role="columnheader" className={`${heading} pl-(--edge)`}>
            Medicine
          </th>
          <th role="columnheader" className={heading}>
            Product
          </th>
          <th role="columnheader" className={`${heading} bg-cream lg:min-w-44 lg:text-right`}>
            Price
          </th>
          <th role="columnheader" className={`${heading} lg:min-w-46`}>
            Stock
          </th>
          <th role="columnheader" className={`${heading} lg:w-40`}>
            Price checked
          </th>
          <th role="columnheader" className={`${heading} lg:w-16`}>
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block lg:table-row-group">
        {listings.map((listing) => (
          <ListingRow key={listing.id} listing={listing} branch={branch} onRemove={() => onRemove(listing)} />
        ))}
      </tbody>
    </table>
  );
}

function ListingRow({ listing, branch, onRemove }: { listing: Listing; branch: Branch; onRemove: () => void }) {
  const name = listing.brandName ?? listing.medicine;
  const text = 'max-lg:col-span-2 max-lg:pl-(--edge) max-lg:pr-16 lg:px-4 lg:py-3.5';
  const block = 'relative h-19 p-0';
  return (
    <tr
      role="row"
      className="relative grid grid-cols-2 border-ink max-lg:border-b-2 lg:table-row lg:border-t lg:border-ink/25"
    >
      <td role="cell" className={`${text} max-lg:pt-4 lg:pl-(--edge)`}>
        <span className="block text-lg leading-tight font-bold">{listing.medicine}</span>
        {listing.strength} {listing.form}
      </td>
      <td role="cell" className={text}>
        <span className="lg:block lg:text-lg lg:leading-tight">{listing.brandName ?? 'Generic'}</span>
        <span className="lg:hidden">, </span>
        <span className="whitespace-nowrap">{formatPack(listing.units, listing.unit)}</span>
      </td>
      <td role="cell" className={`${block} bg-cream max-lg:order-1`}>
        <PriceField listing={listing} branchId={branch.id} currency={branch.currency} name={name} />
      </td>
      <td role="cell" className={`${block} max-lg:order-1`}>
        <StockField listing={listing} branchId={branch.id} name={name} />
      </td>
      <td role="cell" className={`${text} text-soft max-lg:pb-3.5`}>
        <PriceAge listing={listing} branchId={branch.id} name={name} />
      </td>
      <td role="cell" className="p-0 max-lg:absolute max-lg:top-0 max-lg:right-0">
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}, ${formatPack(listing.units, listing.unit)}`}
          title="Remove"
          className="grid h-19 w-16 place-items-center text-soft -outline-offset-6 hover:bg-red hover:text-white hover:outline-white"
        >
          <Icon name="remove" className="size-5" />
        </button>
      </td>
    </tr>
  );
}

const STOCK: Record<Stock, { label: string; look: string }> = {
  in_stock: { label: 'In stock', look: 'bg-green-tint text-green-dark outline-green' },
  low: { label: 'Low', look: 'bg-mango text-ink outline-ink' },
  out: { label: 'Out', look: 'bg-red text-white outline-white' },
};

function StockField({ listing, branchId, name }: { listing: Listing; branchId: string; name: string }) {
  const update = useUpdateListing(branchId, listing.id);
  const toast = useToast();
  const { look } = STOCK[listing.stock];
  return (
    <>
      <select
        aria-label={`Stock of ${name}`}
        value={update.isPending ? update.variables.stock : listing.stock}
        onChange={(event) =>
          update.mutate(
            { stock: event.target.value as Stock },
            { onError: (error) => toast({ tone: 'error', message: `Stock not saved. ${explainError(error).title}` }) },
          )
        }
        className={`absolute inset-0 size-full appearance-none pl-4 text-lg font-bold -outline-offset-6 ${look}`}
      >
        {Object.entries(STOCK).map(([value, { label }]) => (
          <option key={value} value={value} className="bg-white text-ink">
            {label}
          </option>
        ))}
      </select>
      <span
        className={`pointer-events-none absolute inset-y-0 right-3 flex items-center gap-2 text-lg tabular-nums ${look} bg-transparent`}
      >
        {listing.quantity !== null && listing.quantity > 0 && listing.quantity}
        <Icon name="down" className="size-5" />
      </span>
    </>
  );
}

/** How old the price is, and a way to say it still holds without typing it again. */
function PriceAge({ listing, branchId, name }: { listing: Listing; branchId: string; name: string }) {
  const update = useUpdateListing(branchId, listing.id);
  const toast = useToast();
  const stale = isStale(listing);
  return (
    <span className={`flex flex-wrap items-baseline gap-x-3 ${stale ? 'font-semibold text-amber' : ''}`}>
      <span className="whitespace-nowrap">
        <span className="lg:hidden">Price checked </span>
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
    <Dialog short title={`Remove ${name}?`} onClose={onClose}>
      <p className="px-(--edge) py-6 text-lg text-pretty">
        {name} {listing.strength}, {formatPack(listing.units, listing.unit)}, will no longer be listed at {branch.name}.
        If it is only sold out, set its stock to Out instead and keep the price.
      </p>
      {remove.isError && (
        <p role="alert" className="bg-amber px-(--edge) py-3 text-white">
          {explainError(remove.error).title}
        </p>
      )}
      <div className="grid grid-cols-2">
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
