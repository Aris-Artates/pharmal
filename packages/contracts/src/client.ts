import { z } from 'zod';
import {
  Branch,
  Catalogue,
  City,
  Listing,
  Me,
  Offer,
  Product,
  SignInOptions,
  type BranchUpdate,
  type ListingUpdate,
  type NewBranch,
  type NewListing,
  type OfferSearch,
} from './schemas.ts';

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** What to tell someone when a request fails. A server that crashed counts as one that isn't answering. */
export function explainError(error: Error): { title: string; advice?: string } {
  if (error instanceof ApiError && error.status < 500) return { title: error.message };
  return { title: 'PharmaL’s server is not answering.', advice: 'Check your connection, then try again.' };
}

export type Client = ReturnType<typeof createClient>;

/** The one place that knows the API's addresses. `baseUrl` is '' when the page and the API share an address. */
export function createClient(baseUrl: string, request: typeof fetch = fetch) {
  async function call<T extends z.ZodType>(
    schema: T,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<z.output<T>> {
    const response = await request(`${baseUrl}/api${path}`, {
      method,
      ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const text = await response.text();
    if (!response.ok) throw new ApiError(response.status, errorMessage(text) ?? `Request failed (${response.status})`);
    return schema.parse(text ? JSON.parse(text) : undefined);
  }

  return {
    catalogue: () => call(Catalogue, 'GET', '/catalogue'),
    cities: () => call(z.array(City), 'GET', '/cities'),
    // POST keeps locations and medicine names out of URL logs.
    searchOffers: (search: OfferSearch) => call(z.array(Offer), 'POST', '/offers/search', search),

    signInOptions: () => call(SignInOptions, 'GET', '/sign-in-options'),
    signInAsSample: (email: string) => call(z.unknown(), 'POST', '/auth/sample/sign-in', { email }),
    signOut: () => call(z.unknown(), 'POST', '/auth/sign-out', {}),
    me: () => call(Me, 'GET', '/me'),

    branches: (pharmacyId: string) => call(z.array(Branch), 'GET', `/pharmacies/${pharmacyId}/branches`),
    addBranch: (pharmacyId: string, branch: NewBranch) =>
      call(Branch, 'POST', `/pharmacies/${pharmacyId}/branches`, branch),
    updateBranch: (pharmacyId: string, branchId: string, update: BranchUpdate) =>
      call(Branch, 'PATCH', `/pharmacies/${pharmacyId}/branches/${branchId}`, update),

    products: () => call(z.array(Product), 'GET', '/products'),
    listings: (pharmacyId: string, branchId: string) =>
      call(z.array(Listing), 'GET', `/pharmacies/${pharmacyId}/branches/${branchId}/listings`),
    addListing: (pharmacyId: string, branchId: string, listing: NewListing) =>
      call(Listing, 'POST', `/pharmacies/${pharmacyId}/branches/${branchId}/listings`, listing),
    updateListing: (pharmacyId: string, listingId: string, update: ListingUpdate) =>
      call(Listing, 'PATCH', `/pharmacies/${pharmacyId}/listings/${listingId}`, update),
    removeListing: (pharmacyId: string, listingId: string) =>
      call(z.unknown(), 'DELETE', `/pharmacies/${pharmacyId}/listings/${listingId}`),
  };
}

function errorMessage(text: string): string | undefined {
  try {
    const { message } = JSON.parse(text) as { message?: string | string[] };
    return Array.isArray(message) ? message.join(', ') : message;
  } catch {
    return undefined;
  }
}
