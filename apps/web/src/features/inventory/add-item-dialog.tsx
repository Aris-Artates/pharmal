'use client';

import { explainError, formatPack, type Branch, type Listing, type Product } from '@pharmal/contracts';
import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { LoadState } from '@/ui/load-state';
import { useToast } from '@/ui/toast';
import { parsePrice } from './price';
import { matches } from './search';
import { useAddListing } from './use-listings';

interface AddItemDialogProps {
  branch: Branch;
  listings: Listing[];
  onClose: () => void;
}

export function AddItemDialog({ branch, listings, onClose }: AddItemDialogProps) {
  const products = useQuery({ queryKey: ['products'], queryFn: api.products, staleTime: Infinity });
  return (
    <Dialog title={`Add an item to ${branch.name}`} onClose={onClose}>
      {products.data ? (
        <AddItemForm branch={branch} listings={listings} products={products.data} onDone={onClose} />
      ) : (
        <LoadState query={products} label="Loading products" />
      )}
    </Dialog>
  );
}

const nameOf = (product: Pick<Product, 'brandName' | 'medicine'>) => product.brandName ?? product.medicine;

function AddItemForm({
  branch,
  listings,
  products,
  onDone,
}: {
  branch: Branch;
  listings: Listing[];
  products: Product[];
  onDone: () => void;
}) {
  const add = useAddListing(branch.id);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [product, setProduct] = useState<Product>();
  const [problem, setProblem] = useState<string>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget);
    const price = parsePrice(String(typed.get('price')));
    const units = Number(typed.get('units'));
    if (!product) return setProblem('Choose a product first.');
    if (price === undefined) return setProblem('Type a price like 12.50.');
    if (!Number.isInteger(units) || units < 1) return setProblem('Type how many are in the pack, such as 10.');
    setProblem(undefined);
    add.mutate(
      { productId: product.id, price, units },
      {
        onSuccess: () => {
          toast({ message: `${nameOf(product)} is now listed at ${branch.name}.` });
          onDone();
        },
        onError: (error) => setProblem(explainError(error).title),
      },
    );
  }

  const found = products
    .filter((p) => matches(search, p))
    .sort(
      (a, b) => nameOf(a).localeCompare(nameOf(b), 'en', { numeric: true }) || a.strength.localeCompare(b.strength),
    );

  return (
    <form onSubmit={submit} className="flex min-h-[32rem] flex-1 basis-0 flex-col">
      <Field
        type="search"
        label="Product"
        placeholder="Medicine or brand"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <fieldset className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <legend className="sr-only">Products that match</legend>
        {found.map((p) => {
          const listed = listings.filter((l) => isSame(l, p)).map((l) => formatPack(l.units, l.unit));
          return (
            <label
              key={p.id}
              className="flex cursor-pointer items-center gap-4 border-b border-ink/25 px-(--edge) py-3 leading-snug hover:bg-ground has-checked:bg-mango has-focus-visible:outline-3 has-focus-visible:-outline-offset-6 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name="product"
                checked={product?.id === p.id}
                onChange={() => setProduct(p)}
                className="size-4.5 shrink-0 accent-ink outline-none"
              />
              <span className="flex-1">
                <span className="text-lg font-bold">{nameOf(p)}</span>{' '}
                <span className="block">
                  {p.brandName ? `${p.medicine} ` : 'generic '}
                  {p.strength} {p.form}
                </span>
              </span>
              {listed.length > 0 && (
                <span className="w-[13ch] shrink-0 text-right text-sm">Listed, {listed.join(' and ')}</span>
              )}
            </label>
          );
        })}
        {found.length === 0 && <p className="px-(--edge) py-6 text-lg">No product matches “{search.trim()}”.</p>}
      </fieldset>
      {/* A new product brings its own usual pack size. */}
      <div key={product?.id} className="grid grid-cols-2 border-t-2 border-ink *:last:border-l-2">
        <Field name="price" label="Price in pesos" inputMode="decimal" autoComplete="off" placeholder="12.50" />
        <Field
          name="units"
          type="number"
          min={1}
          max={10_000}
          label={product ? `How many ${formatPack(2, product.unit).replace(/^2 /, '')}` : 'Pack size'}
          defaultValue={product?.packSize}
        />
      </div>
      {problem && (
        <p role="alert" className="bg-red px-(--edge) py-3 text-lg font-semibold text-white">
          {problem}
        </p>
      )}
      <div className="grid grid-cols-[2fr_3fr]">
        <Button look="quiet" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          Add item
        </Button>
      </div>
    </form>
  );
}

const isSame = (listing: Listing, product: Product) =>
  listing.medicine === product.medicine &&
  listing.strength === product.strength &&
  listing.form === product.form &&
  listing.brandName === product.brandName;
