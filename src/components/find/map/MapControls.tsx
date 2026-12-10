import {
  List,
  LocateFixed,
  Maximize,
  Minimize,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MapControlsProps {
  onToggleView: () => void; // switch to list view
  filtersOpen: boolean;
  onToggleFilters: () => void; // show/hide sidebar filters (mobile overlay)
  onLocate: () => void; // geolocate user (handled by FindMap, passed down)
  onReset: () => void; // reset to Rwanda view (handled by FindMap, passed down)
  onFullscreen: () => void; // fullscreen the map container (handled by FindMap, passed down)
  isFullscreen: boolean;
  className?: string;
}

/** Dark glass square button shared by every control in the stack. */
const BUTTON_CLASS =
  'flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 ' +
  'bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ' +
  'disabled:opacity-50';

/**
 * Floating glass control stack for the Kora Find map. Purely presentational:
 * the map engine owns every action and passes it in as a callback.
 */
export function MapControls({
  onToggleView,
  filtersOpen,
  onToggleFilters,
  onLocate,
  onReset,
  onFullscreen,
  isFullscreen,
  className,
}: MapControlsProps) {
  return (
    <div
      className={cn('flex flex-col gap-2', className)}
      role="group"
      aria-label="Map controls"
    >
      <button
        type="button"
        onClick={onToggleView}
        aria-label="Switch to list view"
        title="Switch to list view"
        className={BUTTON_CLASS}
      >
        <List className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToggleFilters}
        aria-label="Toggle filters"
        title="Toggle filters"
        aria-pressed={filtersOpen}
        className={cn(
          BUTTON_CLASS,
          filtersOpen && 'border-emerald-300/50 bg-white/20 ring-2 ring-emerald-400/60'
        )}
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onLocate}
        aria-label="Find my location"
        title="Find my location"
        className={BUTTON_CLASS}
      >
        <LocateFixed className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onReset}
        aria-label="Reset view to Rwanda"
        title="Reset view to Rwanda"
        className={BUTTON_CLASS}
      >
        <RotateCcw className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onFullscreen}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        className={BUTTON_CLASS}
      >
        {isFullscreen ? (
          <Minimize className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Maximize className="h-5 w-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default MapControls;
