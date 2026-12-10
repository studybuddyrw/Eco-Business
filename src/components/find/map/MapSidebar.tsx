import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Store,
  X,
} from 'lucide-react';

import AnimatedList from '@/components/reactbits/AnimatedList';
import { SEARCH_DEBOUNCE_MS } from '@/lib/map/config';
import { RWANDA_DISTRICT_GROUPS } from '@/lib/map/rwanda';
import {
  countActiveFilters,
  hasPreciseLocation,
  type MapBusiness,
  type MapDataState,
  type MapFilters,
} from '@/lib/map/types';
import { cn } from '@/lib/utils';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/types';

export interface MapSidebarProps {
  /** Current filtered results (may be capped by the viewport query). */
  businesses: MapBusiness[];
  state: MapDataState; // 'loading' | 'ready' | 'error' | 'setup-missing'
  error: string | null;
  filters: MapFilters;
  onFiltersChange: (filters: MapFilters) => void;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Businesses saved/bookmarked by this browser (full records for rendering). */
  savedBusinesses: MapBusiness[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  hasMore: boolean;
  onLoadMore: () => void;
  onResetFilters: () => void;
  onReload: () => void;
  /**
   * Optional layout classes from the container (positioning/width). Merged
   * last so the container wins over the defaults below.
   */
  className?: string;
}

/**
 * Typed view over the vendored JS AnimatedList: its untyped defaults infer
 * `never[]` for `items` and `number` for `width`, so we state the contract
 * we actually use.
 */
interface AnimatedListProps {
  items: MapBusiness[];
  onItemSelect?: (item: MapBusiness, index: number) => void;
  renderItem?: (item: MapBusiness, index: number, isSelected: boolean) => JSX.Element;
  initialSelectedIndex?: number;
  theme?: 'dark' | 'light';
  animation?: 'pop' | 'slide' | 'fade';
  width?: number | string;
  maxHeight?: number;
  frame?: boolean;
  accentColor?: string;
  selectOnHover?: boolean;
  enableArrowNavigation?: boolean;
  className?: string;
}

const TypedAnimatedList = AnimatedList as unknown as ComponentType<AnimatedListProps>;

const CATEGORY_OPTIONS = Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][];

const LISTING_SOURCE_OPTIONS: { value: MapFilters['listingSource']; label: string }[] = [
  { value: '', label: 'Any listing source' },
  { value: 'kora_owner', label: 'Kora business' },
  { value: 'community', label: 'Community listing' },
  { value: 'partner', label: 'Partner listing' },
];

const CONTROL_CLASS =
  'w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 outline-none transition focus:ring-2 focus:ring-emerald-400/40 [&>option]:bg-[#0c1219] [&>option]:text-white';

const LABEL_CLASS = 'mb-1 block text-xs uppercase tracking-wide text-white/40';

const BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 focus:ring-2 focus:ring-emerald-400/40 disabled:cursor-not-allowed disabled:opacity-40';

function categoryLabelOf(business: MapBusiness): string {
  return BUSINESS_TYPE_LABELS[business.type as BusinessType] ?? business.type;
}

function KoraMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-black text-[#04070c]',
        className
      )}
      aria-hidden="true"
    >
      K
    </span>
  );
}

/** Logo with an honest fallback icon when the record has no usable image. */
function BusinessLogo({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-9 w-9 shrink-0 rounded-lg border border-white/10 object-cover"
      />
    );
  }

  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/45"
      role="img"
      aria-label={`${name} logo`}
    >
      <Store className="h-4 w-4" />
    </span>
  );
}

interface ResultRowProps {
  business: MapBusiness;
  isSelected: boolean;
  isHovered: boolean;
  isSaved: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onToggleSave: (id: string) => void;
}

function ResultRow({
  business,
  isSelected,
  isHovered,
  isSaved,
  onSelect,
  onHover,
  onToggleSave,
}: ResultRowProps) {
  const secondary = `${categoryLabelOf(business)} · ${business.district || business.location}`;

  return (
    <div
      onMouseEnter={() => onHover(business.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onSelect(business.id)}
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 transition',
        isSelected
          ? 'border-l-emerald-400 bg-white/10'
          : isHovered
            ? 'border-l-emerald-400/40 bg-white/[0.06]'
            : 'border-l-transparent bg-white/[0.03]'
      )}
    >
      <BusinessLogo src={business.logo_url} name={business.name} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-white">{business.name}</span>
          {business.verification_status === 'verified' && (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
              Verified
            </span>
          )}
        </div>
        <p className="truncate text-xs text-white/50">{secondary}</p>
        {!hasPreciseLocation(business) && (
          <span className="mt-1 inline-block rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-white/40">
            No map location
          </span>
        )}
      </div>

      <button
        type="button"
        aria-label={isSaved ? `Remove ${business.name} from saved` : `Save ${business.name}`}
        aria-pressed={isSaved}
        onClick={(event) => {
          event.stopPropagation();
          onToggleSave(business.id);
        }}
        className="shrink-0 rounded-md p-1.5 text-white/40 transition hover:bg-white/10 hover:text-emerald-300 focus:ring-2 focus:ring-emerald-400/40"
      >
        {isSaved ? (
          <BookmarkCheck className="h-4 w-4 text-emerald-400" />
        ) : (
          <Bookmark className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}

export function MapSidebar(props: MapSidebarProps): JSX.Element {
  const {
    businesses,
    state,
    error,
    filters,
    onFiltersChange,
    selectedId,
    hoveredId,
    onSelect,
    onHover,
    savedBusinesses,
    savedIds,
    onToggleSave,
    collapsed,
    onToggleCollapse,
    hasMore,
    onLoadMore,
    onResetFilters,
    onReload,
    className,
  } = props;

  const [localQuery, setLocalQuery] = useState(filters.query);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const filtersRef = useRef(filters);
  const changeRef = useRef(onFiltersChange);
  filtersRef.current = filters;
  changeRef.current = onFiltersChange;

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Keep the input in sync when filters change from the outside (reset, map sync).
  useEffect(() => {
    setLocalQuery((previous) => (previous === filters.query ? previous : filters.query));
  }, [filters.query]);

  // Debounced propagation of the typed query.
  useEffect(() => {
    if (localQuery === filtersRef.current.query) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      changeRef.current({ ...filtersRef.current, query: localQuery });
    }, SEARCH_DEBOUNCE_MS);
    return clearTimer;
  }, [localQuery]);

  // Close the suggestions on click-away / Escape.
  useEffect(() => {
    if (!suggestionsOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSuggestionsOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [suggestionsOpen]);

  useEffect(() => clearTimer, []);

  const suggestions = useMemo(() => {
    const needle = localQuery.trim().toLowerCase();
    if (!needle) return [] as MapBusiness[];
    const seen = new Set<string>();
    const matches: MapBusiness[] = [];
    for (const business of businesses) {
      if (!business.name.toLowerCase().includes(needle)) continue;
      const key = business.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push(business);
      if (matches.length >= 6) break;
    }
    return matches;
  }, [businesses, localQuery]);

  const activeCount = countActiveFilters(filters);
  const initialSelectedIndex = selectedId
    ? businesses.findIndex((business) => business.id === selectedId)
    : -1;
  const needsLocationNote = businesses.some((business) => !hasPreciseLocation(business));

  const commitQuery = (query: string) => {
    clearTimer();
    setLocalQuery(query);
    changeRef.current({ ...filtersRef.current, query });
  };

  const pickSuggestion = (suggestion: MapBusiness) => {
    const query = suggestion.name;
    const firstMatch =
      businesses.find((business) => business.name.trim().toLowerCase() === query.trim().toLowerCase()) ??
      suggestion;
    commitQuery(query);
    setSuggestionsOpen(false);
    onSelect(firstMatch.id);
  };

  // ---------------------------------------------------------------- collapsed
  if (collapsed) {
    return (
      <div
        className={cn(
          'flex h-full w-14 shrink-0 flex-col items-center gap-3 border-r border-white/10 bg-[#070b10]/92 py-3 backdrop-blur-xl',
          className
        )}
      >
        <KoraMark />
        <button
          type="button"
          aria-label="Expand search panel"
          onClick={onToggleCollapse}
          className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white focus:ring-2 focus:ring-emerald-400/40"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // --------------------------------------------------------------- expanded
  return (
    <div
      className={cn(
        'flex h-full min-h-0 w-[340px] max-w-full shrink-0 flex-col border-r border-white/10 bg-[#070b10]/92 backdrop-blur-xl',
        className
      )}
    >
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <KoraMark />
          <span className="text-sm font-semibold tracking-tight text-white">Kora Find</span>
        </div>
        <button
          type="button"
          aria-label="Collapse panel"
          onClick={onToggleCollapse}
          className="rounded-lg p-1.5 text-white/45 transition hover:bg-white/10 hover:text-white focus:ring-2 focus:ring-emerald-400/40"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {/* Search */}
        <div ref={searchRef} className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="text"
            value={localQuery}
            onChange={(event) => {
              setLocalQuery(event.target.value);
              setSuggestionsOpen(event.target.value.trim().length > 0);
            }}
            onFocus={() => {
              if (localQuery.trim()) setSuggestionsOpen(true);
            }}
            placeholder="Search businesses…"
            aria-label="Search businesses"
            className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-9 pr-9 text-sm text-white placeholder:text-white/35 outline-none transition focus:ring-2 focus:ring-emerald-400/40"
          />
          {localQuery.length > 0 && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                commitQuery('');
                setSuggestionsOpen(false);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {suggestionsOpen && localQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-white/10 bg-[#0c1219] shadow-2xl">
              {suggestions.length === 0 ? (
                <p className="px-3 py-2.5 text-sm text-white/40">No matching names</p>
              ) : (
                suggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    type="button"
                    onClick={() => pickSuggestion(suggestion)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-white/75 transition hover:bg-white/5"
                  >
                    <span className="truncate">{suggestion.name}</span>
                    {suggestion.district && (
                      <span className="shrink-0 text-xs text-white/35">{suggestion.district}</span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Filters */}
        <details
          open
          className="group mt-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs uppercase tracking-wide text-white/40 [&::-webkit-details-marker]:hidden">
            <span>Filters</span>
            <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
          </summary>

          <div className="mt-3 space-y-2.5">
            <label className="block">
              <span className={LABEL_CLASS}>Category</span>
              <select
                value={filters.category}
                onChange={(event) => onFiltersChange({ ...filters, category: event.target.value })}
                className={CONTROL_CLASS}
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={LABEL_CLASS}>District</span>
              <select
                value={filters.district}
                onChange={(event) => onFiltersChange({ ...filters, district: event.target.value })}
                className={CONTROL_CLASS}
              >
                <option value="">All districts</option>
                {RWANDA_DISTRICT_GROUPS.map((group) => (
                  <optgroup key={group.province} label={group.province}>
                    {group.districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={LABEL_CLASS}>Listing source</span>
              <select
                value={filters.listingSource}
                onChange={(event) =>
                  onFiltersChange({
                    ...filters,
                    listingSource: event.target.value as MapFilters['listingSource'],
                  })
                }
                className={CONTROL_CLASS}
              >
                {LISTING_SOURCE_OPTIONS.map((option) => (
                  <option key={option.value || 'any'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className={LABEL_CLASS}>Quick filters</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={filters.verifiedOnly}
                  onClick={() =>
                    onFiltersChange({ ...filters, verifiedOnly: !filters.verifiedOnly })
                  }
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs transition focus:ring-2 focus:ring-emerald-400/40',
                    filters.verifiedOnly
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10'
                  )}
                >
                  Verified only
                </button>
                <button
                  type="button"
                  aria-pressed={filters.hasWebsite}
                  onClick={() => onFiltersChange({ ...filters, hasWebsite: !filters.hasWebsite })}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs transition focus:ring-2 focus:ring-emerald-400/40',
                    filters.hasWebsite
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10'
                  )}
                >
                  Has website
                </button>
                <button
                  type="button"
                  aria-pressed={filters.koraAccountOnly}
                  onClick={() =>
                    onFiltersChange({ ...filters, koraAccountOnly: !filters.koraAccountOnly })
                  }
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs transition focus:ring-2 focus:ring-emerald-400/40',
                    filters.koraAccountOnly
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-white/5 text-white/60 hover:bg-white/10'
                  )}
                >
                  Kora account
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-xs text-white/40">
                {activeCount} active {activeCount === 1 ? 'filter' : 'filters'}
              </span>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-xs font-medium text-emerald-300 transition hover:text-emerald-200 focus:ring-2 focus:ring-emerald-400/40"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </details>

        {/* Results header */}
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-white">
            {state === 'loading'
              ? 'Searching…'
              : `${businesses.length} result${businesses.length === 1 ? '' : 's'}`}
          </p>
        </div>
        {state === 'setup-missing' && (
          <p className="mt-1 text-xs text-white/45">Results are unavailable right now.</p>
        )}

        {/* Results list / states */}
        <div className="mt-2">
          {state === 'loading' && businesses.length === 0 ? (
            <div className="space-y-2" aria-hidden="true">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-lg bg-white/5" />
              ))}
            </div>
          ) : state === 'error' ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-center">
              <AlertCircle className="mx-auto mb-2 h-5 w-5 text-rose-300/80" />
              <p className="text-sm leading-6 text-white/70">
                {error ?? 'Something went wrong while loading businesses.'}
              </p>
              <button type="button" onClick={onReload} className={cn(BUTTON_CLASS, 'mt-3')}>
                Try again
              </button>
            </div>
          ) : state === 'setup-missing' ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-center">
              <p className="text-sm leading-6 text-white/70">
                The business tables are not in this Supabase project yet. Run
                supabase-schema.sql once in the SQL editor, then reload.
              </p>
              <button type="button" onClick={onReload} className={cn(BUTTON_CLASS, 'mt-3')}>
                Reload
              </button>
            </div>
          ) : state === 'ready' && businesses.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-center">
              <p className="text-sm leading-6 text-white/70">No businesses match these filters.</p>
              <button type="button" onClick={onResetFilters} className={cn(BUTTON_CLASS, 'mt-3')}>
                Reset filters
              </button>
            </div>
          ) : (
            <TypedAnimatedList
              items={businesses}
              theme="dark"
              width="100%"
              maxHeight={360}
              frame={false}
              accentColor="#34d399"
              initialSelectedIndex={initialSelectedIndex}
              onItemSelect={(business: MapBusiness) => onSelect(business.id)}
              renderItem={(business: MapBusiness, _index: number, isSelected: boolean) => (
                <ResultRow
                  business={business}
                  isSelected={isSelected || business.id === selectedId}
                  isHovered={hoveredId === business.id}
                  isSaved={savedIds.includes(business.id)}
                  onSelect={onSelect}
                  onHover={onHover}
                  onToggleSave={onToggleSave}
                />
              )}
            />
          )}
        </div>

        {needsLocationNote && (
          <p className="mt-2 text-xs leading-5 text-white/40">
            Businesses without a confirmed location don't appear on the map — switch to List view to
            see every result.
          </p>
        )}

        {hasMore && (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={state === 'loading'}
            className={cn(BUTTON_CLASS, 'mt-3 w-full')}
          >
            {state === 'loading' && <Loader2 className="h-4 w-4 animate-spin" />}
            {state === 'loading' ? 'Loading…' : 'Load more'}
          </button>
        )}

        {/* Saved businesses */}
        <details open className="group mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs uppercase tracking-wide text-white/40 [&::-webkit-details-marker]:hidden">
            <span>
              Saved businesses
              <span className="ml-1.5 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] normal-case text-white/60">
                {savedBusinesses.length}
              </span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
          </summary>

          {savedBusinesses.length === 0 ? (
            <p className="mt-2 text-xs leading-5 text-white/45">
              Nothing saved yet — tap the bookmark on any business.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {savedBusinesses.map((business) => (
                <li key={business.id}>
                  <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1.5 transition hover:bg-white/5">
                    <button
                      type="button"
                      onClick={() => onSelect(business.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left focus:ring-2 focus:ring-emerald-400/40"
                    >
                      <BusinessLogo src={business.logo_url} name={business.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-white">{business.name}</span>
                        <span className="block truncate text-xs text-white/45">
                          {business.district || business.location}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${business.name} from saved`}
                      aria-pressed={true}
                      onClick={() => onToggleSave(business.id)}
                      className="shrink-0 rounded-md p-1.5 text-emerald-400 transition hover:bg-white/10 focus:ring-2 focus:ring-emerald-400/40"
                    >
                      <BookmarkCheck className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </details>
      </div>
    </div>
  );
}

export default MapSidebar;
