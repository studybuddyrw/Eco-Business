/**
 * Shared contracts for the Kora Find map.
 * Every map/list/detail component talks through these types so the two-way
 * sync stays predictable.
 */

/** Business rows as the map consumes them (subset of public.businesses). */
export interface MapBusiness {
  id: string;
  name: string;
  /** BusinessType value, e.g. 'retail' | 'restaurant' … */
  type: string;
  /** Free-text address the owner entered. */
  location: string;
  district: string | null;
  sector: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  /** Opening hours are only rendered when the listing is verified. */
  opening_hours: string | null;
  listing_source: ListingSource;
  verification_status: VerificationStatus;
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
}

export type ListingSource = 'kora_owner' | 'community' | 'partner';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

/**
 * True when the business itself manages a Kora account ('kora_owner'
 * listings). Community/partner listings were added on its behalf.
 */
export function hasKoraAccount(business: Pick<MapBusiness, 'listing_source'>): boolean {
  return business.listing_source === 'kora_owner';
}

/** True only when both coordinates exist and are plausible numbers. */
export function hasPreciseLocation(
  business: Pick<MapBusiness, 'latitude' | 'longitude'>
): boolean {
  return (
    typeof business.latitude === 'number' &&
    typeof business.longitude === 'number' &&
    Number.isFinite(business.latitude) &&
    Number.isFinite(business.longitude)
  );
}

export interface MapFilters {
  /** Free-text search over name / location / district / sector. */
  query: string;
  /** '' = all categories, otherwise a BusinessType value. */
  category: string;
  /** '' = all districts. */
  district: string;
  verifiedOnly: boolean;
  hasWebsite: boolean;
  koraAccountOnly: boolean;
  /** '' = any listing source. */
  listingSource: '' | ListingSource;
}

export const EMPTY_MAP_FILTERS: MapFilters = {
  query: '',
  category: '',
  district: '',
  verifiedOnly: false,
  hasWebsite: false,
  koraAccountOnly: false,
  listingSource: '',
};

export function countActiveFilters(filters: MapFilters): number {
  let count = 0;
  if (filters.query.trim()) count += 1;
  if (filters.category) count += 1;
  if (filters.district) count += 1;
  if (filters.verifiedOnly) count += 1;
  if (filters.hasWebsite) count += 1;
  if (filters.koraAccountOnly) count += 1;
  if (filters.listingSource) count += 1;
  return count;
}

/** Geographic viewport in degrees (south/west/north/east). */
export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export type MapDataState = 'loading' | 'ready' | 'error' | 'setup-missing';

export interface MapDataResult {
  businesses: MapBusiness[];
  state: MapDataState;
  /** Human readable error when state === 'error'. */
  error: string | null;
  /** True when the fetch hit the row limit and more may exist in view. */
  hasMore: boolean;
  /** Loads the next page for the current viewport/filters. */
  loadMore: () => void;
  /** Re-runs the current query. */
  reload: () => void;
}
