import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FindMap } from '@/components/find/map/FindMap';
import { MapSidebar } from '@/components/find/map/MapSidebar';
import { BusinessDetailPanel } from '@/components/find/map/BusinessDetailPanel';
import { BUSINESS_SELECT_COLUMNS, useBusinessMapData } from '@/hooks/useBusinessMapData';
import { supabase } from '@/lib/supabase';
import {
  EMPTY_MAP_FILTERS,
  type MapBounds,
  type MapBusiness,
  type MapFilters,
} from '@/lib/map/types';
import { cn } from '@/lib/utils';

const SAVED_KEY = 'kora.savedBusinesses';

function readSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function sameBounds(a: MapBounds | null, b: MapBounds): boolean {
  if (!a) return false;
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return (
    round(a.south) === round(b.south) &&
    round(a.west) === round(b.west) &&
    round(a.north) === round(b.north) &&
    round(a.east) === round(b.east)
  );
}

export interface FindMapViewProps {
  /** Switch back to the list view (map/list floating control). */
  onShowList: () => void;
  className?: string;
}

/**
 * Container for the Kora Find map view: owns filters, viewport, selection,
 * saved businesses and the two-way sync between the sidebar list and the map.
 * Every business shown here comes from the database — nothing is generated.
 */
export function FindMapView({ onShowList, className }: FindMapViewProps) {
  const [filters, setFilters] = useState<MapFilters>(EMPTY_MAP_FILTERS);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches
  );
  const [focusNonce, setFocusNonce] = useState(0);
  const [savedIds, setSavedIds] = useState<string[]>(readSavedIds);
  const [cacheVersion, setCacheVersion] = useState(0);

  const cacheRef = useRef(new Map<string, MapBusiness>());

  const data = useBusinessMapData(filters, bounds);

  // Keep a record cache so saved/selected businesses stay renderable even
  // when they fall outside the current viewport query.
  useEffect(() => {
    for (const business of data.businesses) {
      cacheRef.current.set(business.id, business);
    }
    if (data.businesses.length) setCacheVersion((value) => value + 1);
  }, [data.businesses]);

  // Saved ids may reference records that are not in the current result set
  // (e.g. after a reload or on a fresh visit) — fetch the missing ones once.
  useEffect(() => {
    if (data.state !== 'ready' && data.state !== 'loading') return;
    const missing = savedIds.filter((id) => !cacheRef.current.has(id));
    if (!missing.length) return;

    let cancelled = false;
    const controller = new AbortController();
    void supabase
      .from('businesses')
      .select(BUSINESS_SELECT_COLUMNS)
      .in('id', missing.slice(0, 50))
      .abortSignal(controller.signal)
      .then(({ data: rows, error }) => {
        if (cancelled || error || !rows) return;
        for (const row of rows as MapBusiness[]) {
          cacheRef.current.set(row.id, row);
        }
        setCacheVersion((value) => value + 1);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [data.state, savedIds]);

  const handleFiltersChange = useCallback((next: MapFilters) => {
    setFilters(next);
    setSelectedId(null);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(EMPTY_MAP_FILTERS);
    setSelectedId(null);
  }, []);

  const handleViewportChange = useCallback((next: MapBounds) => {
    setBounds((previous) => (sameBounds(previous, next) ? previous : next));
  }, []);

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((previous) => {
      const next = previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // Storage may be unavailable (private mode) — the UI still works.
      }
      return next;
    });
  }, []);

  const selectedBusiness = useMemo(() => {
    if (!selectedId) return null;
    return (
      data.businesses.find((business) => business.id === selectedId) ??
      cacheRef.current.get(selectedId) ??
      null
    );
    // cacheVersion participates so saved-record fetches re-resolve selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, data.businesses, cacheVersion]);

  const savedBusinesses = useMemo(
    () =>
      savedIds
        .map((id) => cacheRef.current.get(id))
        .filter((business): business is MapBusiness => Boolean(business)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [savedIds, cacheVersion, data.businesses]
  );

  const showRail = collapsed;

  return (
    <div
      className={cn(
        'relative flex h-[78vh] min-h-[560px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#04070c] shadow-2xl',
        className
      )}
    >
      {/* Mobile backdrop while the panel is open */}
      {!showRail && (
        <button
          type="button"
          aria-label="Close search panel"
          onClick={() => setCollapsed(true)}
          className="absolute inset-0 z-20 bg-black/50 lg:hidden"
        />
      )}

      <MapSidebar
        businesses={data.businesses}
        state={data.state}
        error={data.error}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onSelect={setSelectedId}
        onHover={setHoveredId}
        savedBusinesses={savedBusinesses}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        collapsed={showRail}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        hasMore={data.hasMore}
        onLoadMore={data.loadMore}
        onResetFilters={handleResetFilters}
        onReload={data.reload}
        className={cn(
          'absolute inset-y-0 left-0 z-30 flex flex-col transition-all duration-300 ease-out',
          showRail ? 'w-14 max-lg:hidden' : 'w-[min(340px,90vw)] lg:w-[340px]'
        )}
      />

      <div className="relative min-w-0 flex-1">
        <FindMap
          businesses={data.businesses}
          selectedId={selectedId}
          hoveredId={hoveredId}
          focusNonce={focusNonce}
          loading={data.state === 'loading'}
          onSelect={setSelectedId}
          onClearSelection={() => setSelectedId(null)}
          onHover={setHoveredId}
          onViewportChange={handleViewportChange}
          onToggleView={onShowList}
          filtersOpen={!showRail}
          onToggleFilters={() => setCollapsed((value) => !value)}
          className="absolute inset-0"
        />

        {selectedBusiness && (
          <BusinessDetailPanel
            business={selectedBusiness}
            saved={savedIds.includes(selectedBusiness.id)}
            onToggleSave={handleToggleSave}
            onClose={() => setSelectedId(null)}
            onCenterOnMap={() => setFocusNonce((value) => value + 1)}
            className="absolute inset-x-2 bottom-2 z-20 max-h-[55%] overflow-y-auto sm:inset-x-auto sm:right-3 sm:top-3 sm:bottom-3 sm:max-h-none sm:w-[340px]"
          />
        )}
      </div>
    </div>
  );
}

export default FindMapView;
