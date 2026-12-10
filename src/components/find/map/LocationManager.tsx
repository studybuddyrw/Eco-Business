import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { AlertCircle, Check, Loader2, MapPin, Search, Trash2 } from 'lucide-react';
import {
  KIGALI_CENTER,
  MAP_ATTRIBUTION,
  MAP_STYLE_URL,
  searchPlaces,
  type GeocodeResult,
} from '@/lib/map/config';
import { formatCoordinates, validateCoordinates } from '@/lib/map/rwanda';
import { cn } from '@/lib/utils';

// Worker setup for Vite (documented OpenFreeMap/MapLibre integration).
import '@/lib/map/maplibreSetup';

export interface LocationValue {
  latitude: number | null;
  longitude: number | null;
}

export interface LocationManagerProps {
  /** Currently saved location (may be null — the map then starts on Kigali). */
  latitude: number | null;
  longitude: number | null;
  /** Persist the confirmed coordinates. */
  onSave: (value: LocationValue) => Promise<void> | void;
  /** Remove the stored location (sets both coordinates to null). */
  onClear?: () => Promise<void> | void;
  saving?: boolean;
  className?: string;
}

const INPUT_CLS =
  'w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-400/40';
const BTN_CLS =
  'inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50';

function toNumber(value: string): number {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/**
 * Owner location management: type coordinates, search a place, or drag the
 * pin — then confirm. Every value is validated against the Rwanda bounding
 * box before it can be saved; nothing is invented when a search fails.
 */
export function LocationManager({
  latitude,
  longitude,
  onSave,
  onClear,
  saving = false,
  className,
}: LocationManagerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const mapReadyRef = useRef(false);

  const hasStored = typeof latitude === 'number' && typeof longitude === 'number';
  const [latText, setLatText] = useState(hasStored ? String(latitude) : '');
  const [lonText, setLonText] = useState(hasStored ? String(longitude) : '');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const propsRef = useRef({ latitude, longitude });

  /** Apply a coordinate pair to inputs + marker + map camera. */
  const applyPosition = useCallback(
    (lat: number, lon: number, fly: boolean) => {
      setLatText(lat.toFixed(6));
      setLonText(lon.toFixed(6));
      const marker = markerRef.current;
      if (marker) marker.setLngLat([lon, lat]);
      const map = mapRef.current;
      if (map && fly) {
        map.easeTo({
          center: [lon, lat],
          zoom: Math.max(map.getZoom(), 13),
          duration: 0,
        });
      }
    },
    []
  );

  // Initialise the mini map once.
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const start: [number, number] = hasStored
      ? [longitude as number, latitude as number]
      : KIGALI_CENTER;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: MAP_STYLE_URL,
        center: start,
        zoom: hasStored ? 13 : 10.5,
        attributionControl: false,
        maxBounds: [
          [27.6, -4.4],
          [32.2, -0.3],
        ],
        minZoom: 8,
        maxZoom: 18,
      });
    } catch {
      return; // WebGL unavailable — the manual entry form still works.
    }

    map.addControl(
      new maplibregl.AttributionControl({ compact: true, customAttribution: MAP_ATTRIBUTION })
    );

    const marker = new maplibregl.Marker({ draggable: true, color: '#34d399' })
      .setLngLat(start)
      .addTo(map);

    marker.on('dragend', () => {
      const lngLat = marker.getLngLat();
      applyPosition(lngLat.lat, lngLat.lng, false);
      setMessage(null);
    });

    map.on('click', (event: maplibregl.MapMouseEvent) => {
      applyPosition(event.lngLat.lat, event.lngLat.lng, false);
      setMessage(null);
    });

    mapRef.current = map;
    markerRef.current = marker;
    mapReadyRef.current = true;

    return () => {
      mapReadyRef.current = false;
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // applyPosition is stable; hasStored/start only matter on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow external changes of the stored value (e.g. after a save elsewhere).
  useEffect(() => {
    const previous = propsRef.current;
    propsRef.current = { latitude, longitude };
    if (previous.latitude === latitude && previous.longitude === longitude) return;
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      applyPosition(latitude, longitude, true);
      setLatText(String(latitude));
      setLonText(String(longitude));
    }
  }, [latitude, longitude, applyPosition]);

  const runSearch = useCallback(async () => {
    const term = query.trim();
    if (!term) return;
    setSearching(true);
    setSearchError(null);
    setResults([]);
    try {
      const found = await searchPlaces(term);
      setResults(found);
      if (!found.length) setSearchError('No places found in Rwanda for that search.');
    } catch {
      setSearchError(
        'Place search is unavailable right now — type the coordinates or drag the pin instead.'
      );
    } finally {
      setSearching(false);
    }
  }, [query]);

  const handleManualApply = () => {
    const lat = toNumber(latText);
    const lon = toNumber(lonText);
    const check = validateCoordinates(lat, lon);
    if (!check.ok) {
      setMessage({ kind: 'error', text: check.message ?? 'Invalid coordinates.' });
      return;
    }
    applyPosition(lat, lon, true);
    setMessage({ kind: 'ok', text: `Pin set to ${formatCoordinates(lat, lon)}.` });
  };

  const handleConfirm = async () => {
    const lat = toNumber(latText);
    const lon = toNumber(lonText);
    const check = validateCoordinates(lat, lon);
    if (!check.ok) {
      setMessage({ kind: 'error', text: check.message ?? 'Invalid coordinates.' });
      return;
    }
    await onSave({ latitude: lat, longitude: lon });
    setSavedFlash(true);
    setMessage({ kind: 'ok', text: 'Location saved.' });
    window.setTimeout(() => setSavedFlash(false), 2200);
  };

  const handleClear = async () => {
    await onClear?.();
    setLatText('');
    setLonText('');
    setResults([]);
    setMessage({ kind: 'ok', text: 'Location removed.' });
    const marker = markerRef.current;
    if (marker) {
      marker.setLngLat(KIGALI_CENTER);
    }
    mapRef.current?.easeTo({ center: KIGALI_CENTER, zoom: 10.5, duration: 0 });
  };

  const manualValid = validateCoordinates(toNumber(latText), toNumber(lonText)).ok;

  return (
    <div className={cn('space-y-4', className)}>
      <div>
        <h3 className="text-sm font-semibold text-white">Map location</h3>
        <p className="mt-1 text-xs leading-5 text-white/45">
          Search for your area, drag the pin, or type coordinates — then confirm. The pin must
          land inside Rwanda, and only saved coordinates are shown on Kora Find.
        </p>
      </div>

      {/* ---------------------------------------------------------- search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void runSearch();
              }
            }}
            placeholder="Search a place in Rwanda, e.g. Nyamirambo"
            className={cn(INPUT_CLS, 'pl-9')}
            aria-label="Search for a place in Rwanda"
          />
        </div>
        <button
          type="button"
          onClick={() => void runSearch()}
          disabled={searching || !query.trim()}
          className={cn(BTN_CLS, 'border border-white/10 bg-white/5 text-white/85 hover:bg-white/10')}
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search
        </button>
      </div>

      {searchError && (
        <p className="flex items-start gap-2 text-xs text-amber-300/90" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" />
          {searchError}
        </p>
      )}

      {results.length > 0 && (
        <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-white/10 bg-white/5 p-1">
          {results.map((result) => (
            <li key={`${result.latitude}-${result.longitude}`}>
              <button
                type="button"
                onClick={() => {
                  applyPosition(result.latitude, result.longitude, true);
                  setResults([]);
                  setMessage({
                    kind: 'ok',
                    text: `Pin set to ${formatCoordinates(result.latitude, result.longitude)}.`,
                  });
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-xs text-white/75 transition hover:bg-white/10"
              >
                <MapPin className="mr-1.5 inline h-3.5 w-3.5 text-emerald-400" />
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* ------------------------------------------------------------ map */}
      <div className="relative h-56 overflow-hidden rounded-xl border border-white/10 bg-[#04070c]">
        <div ref={mapContainerRef} className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04070c] to-transparent px-3 pb-2 pt-6 text-[11px] text-white/50">
          Drag the pin or click the map — then press Confirm.
        </div>
      </div>

      {/* -------------------------------------------------- manual entry */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="location-latitude" className="mb-1 block text-xs uppercase tracking-wide text-white/40">
            Latitude
          </label>
          <input
            id="location-latitude"
            type="text"
            inputMode="decimal"
            value={latText}
            onChange={(event) => setLatText(event.target.value)}
            placeholder="-1.9441"
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="location-longitude" className="mb-1 block text-xs uppercase tracking-wide text-white/40">
            Longitude
          </label>
          <input
            id="location-longitude"
            type="text"
            inputMode="decimal"
            value={lonText}
            onChange={(event) => setLonText(event.target.value)}
            placeholder="30.0619"
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleManualApply}
          disabled={!manualValid}
          className={cn(BTN_CLS, 'border border-white/10 bg-white/5 text-white/85 hover:bg-white/10')}
        >
          Use these coordinates
        </button>
        <button
          type="button"
          onClick={() => void handleConfirm()}
          disabled={saving || !manualValid}
          className={cn(
            BTN_CLS,
            'bg-emerald-500 font-semibold text-[#04210f] hover:bg-emerald-400'
          )}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {saving ? 'Saving…' : 'Confirm location'}
        </button>
        {onClear && hasStored && (
          <button
            type="button"
            onClick={() => void handleClear()}
            disabled={saving}
            className={cn(BTN_CLS, 'border border-white/10 text-white/60 hover:bg-white/5')}
          >
            <Trash2 className="h-4 w-4" />
            Remove
          </button>
        )}
      </div>

      {message && (
        <p
          role={message.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-2 text-xs',
            message.kind === 'error' ? 'text-rose-300' : 'text-emerald-300'
          )}
        >
          {message.kind === 'error' ? (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" />
          ) : (
            <Check className="mt-0.5 h-3.5 w-3.5 flex-none" />
          )}
          {message.text}
        </p>
      )}

      {savedFlash && (
        <span className="sr-only" role="status">
          Location saved
        </span>
      )}
    </div>
  );
}

export default LocationManager;
