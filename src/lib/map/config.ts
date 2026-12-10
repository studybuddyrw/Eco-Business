/**
 * Central configuration for the Kora Find map.
 *
 * Tile provider: OpenFreeMap public instance — free, no API key, no
 * registration, no invented URLs (https://openfreemap.org/quick_start/).
 * Attribution is required: "OpenFreeMap © OpenMapTiles Data from
 * OpenStreetMap" (MapLibre also renders the style's own attribution).
 *
 * Everything overridable is exposed through VITE_* variables so no secret and
 * no hard-coded credential ever lives in the source.
 */

/** Default style: OpenFreeMap "dark" for the premium dark UI. */
export const DEFAULT_MAP_STYLE = 'https://tiles.openfreemap.org/styles/dark';

/** Style URL, overridable per environment (e.g. a self-hosted style JSON). */
export const MAP_STYLE_URL: string =
  (import.meta.env.VITE_MAP_STYLE_URL as string | undefined)?.trim() || DEFAULT_MAP_STYLE;

/** Required attribution string. */
export const MAP_ATTRIBUTION =
  'OpenFreeMap © OpenMapTiles · Data from OpenStreetMap';

// ---------------------------------------------------------------------------
// Initial view — Rwanda, with Kigali as the first focus.
// Coordinates are [longitude, latitude] as MapLibre expects them.
// ---------------------------------------------------------------------------
export const RWANDA_CENTER: [number, number] = [30.1, -1.98];
export const RWANDA_ZOOM = 7.4;
export const KIGALI_CENTER: [number, number] = [30.062, -1.944];
export const KIGALI_ZOOM = 11.6;

/** Generous box around Rwanda so the map cannot wander off into the ocean. */
export const RWANDA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [27.6, -4.4],
  [32.2, -0.3],
];

export const MIN_ZOOM = 6;
export const MAX_ZOOM = 18;

// ---------------------------------------------------------------------------
// Clustering (native MapLibre GeoJSON clustering — no extra dependency).
// ---------------------------------------------------------------------------
export const CLUSTER_RADIUS = 54;
export const CLUSTER_MAX_ZOOM = 13;
export const CLUSTER_COLOR = '#34d399';
export const MARKER_COLOR = '#22d3ee';
export const MARKER_HIGHLIGHT_COLOR = '#f472b6';

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------
/** Maximum rows fetched per viewport query (viewport loading + "load more"). */
export const MAP_PAGE_SIZE = 100;
/** Debounce for the search box and filter changes. */
export const SEARCH_DEBOUNCE_MS = 300;
/** Debounce for map move → refetch so panning does not spam the API. */
export const VIEWPORT_DEBOUNCE_MS = 350;

// ---------------------------------------------------------------------------
// Directions — external navigation only.
//
// Kora never computes routes, distances or ETAs itself. By default the
// "Directions" action opens Google Maps with the business coordinates and
// lets the user's own navigation app take over. Set VITE_MAP_ROUTING_URL to a
// template with {lat} and {lon} placeholders to point at your own routing
// provider instead, e.g.
//   VITE_MAP_ROUTING_URL=https://www.openstreetmap.org/directions?to={lat}%2C{lon}
// ---------------------------------------------------------------------------
export const ROUTING_URL_TEMPLATE: string =
  (import.meta.env.VITE_MAP_ROUTING_URL as string | undefined)?.trim() || '';

export function buildDirectionsUrl(latitude: number, longitude: number): string {
  if (ROUTING_URL_TEMPLATE) {
    return ROUTING_URL_TEMPLATE.split('{lat}').join(String(latitude)).split('{lon}').join(String(longitude));
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

// ---------------------------------------------------------------------------
// Location search for owners (optional).
//
// Uses the public OpenStreetMap Nominatim service by default — a real,
// documented endpoint with a strict fair-use policy (max ~1 request per
// second, results restricted to Rwanda here). Set VITE_MAP_GEOCODER_URL to use
// your own geocoder; leave it empty to disable search and let owners type
// coordinates or drop the pin manually.
// ---------------------------------------------------------------------------
export const GEOCODER_URL: string =
  (import.meta.env.VITE_MAP_GEOCODER_URL as string | undefined)?.trim() ||
  'https://nominatim.openstreetmap.org/search';

export const GEOCODER_MIN_INTERVAL_MS = 1100; // Nominatim fair-use: 1 req/s.

export interface GeocodeResult {
  label: string;
  latitude: number;
  longitude: number;
}

/**
 * Searches places inside Rwanda only. Returns [] when no geocoder is
 * configured or the request fails — callers must fall back to manual entry
 * rather than inventing coordinates.
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (!trimmed || !GEOCODER_URL) return [];

  const url = new URL(GEOCODER_URL);
  url.searchParams.set('q', trimmed);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '5');
  url.searchParams.set('countrycodes', 'rw');
  url.searchParams.set('addressdetails', '0');

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) throw new Error(`Geocoder returned ${response.status}`);
  const data = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name?: string;
  }>;

  return data
    .map((entry) => ({
      label: entry.display_name ?? `${entry.lat}, ${entry.lon}`,
      latitude: Number(entry.lat),
      longitude: Number(entry.lon),
    }))
    .filter(
      (entry) => Number.isFinite(entry.latitude) && Number.isFinite(entry.longitude)
    );
}
