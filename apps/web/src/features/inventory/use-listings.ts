import type { Listing, ListingUpdate, NewListing } from '@pharmal/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { usePharmacy } from '../session/portal-shell';

const listingsKey = (pharmacyId: string, branchId: string) => ['listings', pharmacyId, branchId];

export function useListings(branchId: string) {
  const { id } = usePharmacy();
  return useQuery({
    queryKey: listingsKey(id, branchId),
    queryFn: () => api.listings(id, branchId),
    select: sortForReading,
  });
}

/** Changes to one item. They run one after another, so the last one typed is the one that stays. */
export function useUpdateListing(branchId: string, listingId: string) {
  const { id } = usePharmacy();
  const change = useListingsCache(branchId);
  return useMutation({
    scope: { id: listingId },
    mutationFn: (update: ListingUpdate) => api.updateListing(id, listingId, update),
    onSuccess: (saved) => change((listings) => listings.map((l) => (l.id === saved.id ? saved : l))),
  });
}

export function useAddListing(branchId: string) {
  const { id } = usePharmacy();
  const change = useListingsCache(branchId);
  return useMutation({
    mutationFn: (listing: NewListing) => api.addListing(id, branchId, listing),
    onSuccess: (added) => change((listings) => [...listings, added]),
  });
}

export function useRemoveListing(branchId: string) {
  const { id } = usePharmacy();
  const change = useListingsCache(branchId);
  return useMutation({
    mutationFn: (listing: Listing) => api.removeListing(id, listing.id),
    onSuccess: (_, removed) => change((listings) => listings.filter((l) => l.id !== removed.id)),
  });
}

/** Puts what the server answered into the list on screen, so it needs no second download. */
function useListingsCache(branchId: string) {
  const { id } = usePharmacy();
  const queryClient = useQueryClient();
  return (change: (listings: Listing[]) => Listing[]) => {
    queryClient.setQueryData<Listing[]>(listingsKey(id, branchId), (listings) => listings && change(listings));
    void queryClient.invalidateQueries({ queryKey: ['branches', id] }); // it shows how many items each has
  };
}

const compare = new Intl.Collator('en', { numeric: true }).compare; // puts 5 mg before 10 mg

function sortForReading(listings: Listing[]): Listing[] {
  return listings.toSorted(
    (a, b) =>
      compare(a.medicine, b.medicine) ||
      compare(a.form, b.form) ||
      compare(a.strength, b.strength) ||
      compare(b.kind, a.kind) ||
      compare(a.brandName ?? '', b.brandName ?? '') ||
      a.units - b.units,
  );
}
