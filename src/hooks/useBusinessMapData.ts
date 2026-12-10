import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MAP_PAGE_SIZE } from '@/lib/map/config';
import type {
  MapBounds,
  MapBusiness,
  MapDataResult,
  MapDataState,
  MapFilters,
} from '@/lib/map/types';

/** Column list shared by the map data hook and saved-record lookups. */
export const BUSINESS_SELECT_COLUMNS =
  'id, name, type, location, district, sector, phone, email, website, description, logo_url, opening_hours, listing_source, verification_status, latitude, longitude, created_at';

function isMissingSchema(message: string, code?: string) {
  const lower = message.toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('could not find the table')
  );
}

/**
 * Strips characters that would break PostgREST's or=() filter syntax, then
 * trims the query so a filter can never widen beyond a plain text search.
 */
function escapeLike(value: string) {
  return value.replace(/[%,()\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

interface UseBusinessMapDataResult extends MapDataResult {
  /** Total rows currently held (list may be capped per page). */
  count: number;
}

/**
 * Loads published businesses for the Kora Find map.
 *
 * - Applies search/category/district/status filters.
 * - Applies viewport bounds when the map has reported them (viewport
 *   loading); rows without coordinates are excluded from the bounded query
 *   on purpose — an unknown location must never be plotted — and remain
 *   visible in the unbounded (initial) query and in List view.
 * - Cancels superseded requests so fast panning cannot apply stale results.
 */
export function useBusinessMapData(
  filters: MapFilters,
  bounds: MapBounds | null
): UseBusinessMapDataResult {
  const [businesses, setBusinesses] = useState<MapBusiness[]>([]);
  const [state, setState] = useState<MapDataState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const offsetRef = useRef(0);
  const boundsRef = useRef<MapBounds | null>(bounds);
  const filtersRef = useRef(filters);

  boundsRef.current = bounds;
  filtersRef.current = filters;

  const runQuery = useCallback(
    async (offset: number, append: boolean) => {
      const requestId = ++requestIdRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!append) setState('loading');

      try {
        let query = supabase
          .from('businesses')
          .select(BUSINESS_SELECT_COLUMNS)
          .eq('is_published', true);

        const active = filtersRef.current;
        const text = escapeLike(active.query);
        if (text) {
          query = query.or(
            `name.ilike.%${text}%,location.ilike.%${text}%,district.ilike.%${text}%,sector.ilike.%${text}%`
          );
        }
        if (active.category) query = query.eq('type', active.category);
        if (active.district) query = query.ilike('district', active.district);
        if (active.verifiedOnly) query = query.eq('verification_status', 'verified');
        if (active.hasWebsite) {
          query = query.not('website', 'is', null).neq('website', '');
        }
        if (active.koraAccountOnly) {
          query = query.eq('listing_source', 'kora_owner');
        } else if (active.listingSource) {
          query = query.eq('listing_source', active.listingSource);
        }

        const view = boundsRef.current;
        if (view) {
          // NULL coordinates fail every comparison, so rows without a
          // confirmed location are naturally excluded from the bounded query.
          query = query
            .gte('latitude', view.south)
            .lte('latitude', view.north)
            .gte('longitude', view.west)
            .lte('longitude', view.east);
        }

        const { data, error: queryError } = await query
          .order('name', { ascending: true })
          .range(offset, offset + MAP_PAGE_SIZE - 1)
          .abortSignal(controller.signal);

        if (requestId !== requestIdRef.current) return; // superseded

        if (queryError) {
          if (controller.signal.aborted) return;
          if (isMissingSchema(queryError.message, queryError.code)) {
            setBusinesses([]);
            setHasMore(false);
            setState('setup-missing');
            setError(
              'The business tables are not in this Supabase project yet. Run supabase-schema.sql once in the SQL editor, then reload.'
            );
            return;
          }
          setError(queryError.message);
          setState('error');
          return;
        }

        const rows = (data ?? []) as MapBusiness[];
        offsetRef.current = offset + rows.length;
        setHasMore(rows.length >= MAP_PAGE_SIZE);
        setBusinesses((previous) => (append ? [...previous, ...rows] : rows));
        setError(null);
        setState('ready');
      } catch (caught) {
        if (controller.signal.aborted) return;
        if (requestId !== requestIdRef.current) return;
        setError(caught instanceof Error ? caught.message : 'Could not load businesses.');
        setState('error');
      }
    },
    []
  );

  // Fresh query whenever filters, the viewport, or a reload change.
  useEffect(() => {
    offsetRef.current = 0;
    void runQuery(0, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [filters, bounds, reloadNonce, runQuery]);

  const loadMore = useCallback(() => {
    if (state === 'loading') return;
    void runQuery(offsetRef.current, true);
  }, [runQuery, state]);

  const reload = useCallback(() => {
    setReloadNonce((value) => value + 1);
  }, []);

  return {
    businesses,
    state,
    error,
    hasMore,
    loadMore,
    reload,
    count: businesses.length,
  };
}

export default useBusinessMapData;
