import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { MapLayerMouseEvent } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import '@/lib/map/maplibreSetup';
import { hasPreciseLocation, type MapBusiness, type MapBounds } from '@/lib/map/types';
import {
  CLUSTER_COLOR,
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS,
  MAP_ATTRIBUTION,
  MAP_STYLE_URL,
  MARKER_COLOR,
  MARKER_HIGHLIGHT_COLOR,
  MAX_ZOOM,
  MIN_ZOOM,
  RWANDA_CENTER,
  RWANDA_MAX_BOUNDS,
  RWANDA_ZOOM,
  VIEWPORT_DEBOUNCE_MS,
} from '@/lib/map/config';
import { cn } from '@/lib/utils';
import MapControls from './MapControls';

export interface FindMapProps {
  businesses: MapBusiness[];
  selectedId: string | null;
  hoveredId: string | null;
  /** Increments to force a fly-to on the selected business (e.g. "View on map"). */
  focusNonce?: number;
  loading: boolean;
  onSelect: (id: string) => void;
  onClearSelection: () => void;
  onHover: (id: string | null) => void;
  /** Fired (debounced ~350ms after moveend) with the visible viewport. */
  onViewportChange: (bounds: MapBounds) => void;
  /** View-level actions for the floating controls. */
  onToggleView: () => void;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  className?: string;
}

// ---------------------------------------------------------------------------
// Layer + source ids (kept in one place so filters, queries and paint updates
// can never drift apart).
// ---------------------------------------------------------------------------
const SOURCE_ID = 'kora-businesses';
const LAYER_CLUSTERS = 'clusters';
const LAYER_CLUSTER_COUNT = 'cluster-count';
const LAYER_POINTS = 'business-points';
const LAYER_SELECTED = 'business-selected';

/** Sentinel id that never matches a real business, so a layer can be emptied. */
const NO_SELECTION_ID = '__kora_no_selection__';

/** Only font stacks actually served by the OpenFreeMap style endpoint. */
const CLUSTER_FONT = ['Noto Sans Bold'];

const SELECTED_RADIUS = 13;
const SELECTED_HOVER_RADIUS = 16;
const POINT_RADIUS = 8;
const POINT_HOVER_RADIUS = 11;

const MAP_FALLBACK_MESSAGE =
  'The map could not start in this browser (WebGL may be unavailable). Use the list view instead.';

const NOTICE_DURATION_MS = 4500;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Read fresh, so every animation honours the OS reduced-motion setting. */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface BusinessPointFeature {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { id: string; name: string };
}

/**
 * Converts one business into a GeoJSON point, or null when it has no
 * trustworthy coordinates. Nothing without a precise location is ever emitted,
 * so no marker can be drawn on top of a made-up position.
 */
function toPointFeature(business: MapBusiness): BusinessPointFeature | null {
  if (!hasPreciseLocation(business)) return null;
  const { latitude, longitude } = business;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [longitude, latitude] },
    properties: { id: business.id, name: business.name },
  };
}

function buildCollection(businesses: MapBusiness[]): {
  type: 'FeatureCollection';
  features: BusinessPointFeature[];
} {
  const features = businesses.reduce<BusinessPointFeature[]>((acc, business) => {
    const feature = toPointFeature(business);
    if (feature) acc.push(feature);
    return acc;
  }, []);
  return { type: 'FeatureCollection', features };
}

// ---------------------------------------------------------------------------
// Map engine
// ---------------------------------------------------------------------------

export function FindMap({
  businesses,
  selectedId,
  hoveredId,
  focusNonce,
  loading,
  onSelect,
  onClearSelection,
  onHover,
  onViewportChange,
  onToggleView,
  filtersOpen,
  onToggleFilters,
  className,
}: FindMapProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loadedRef = useRef(false);
  const disposedRef = useRef(false);
  const locateMarkerRef = useRef<maplibregl.Marker | null>(null);
  const viewportTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [styleLoaded, setStyleLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Latest props for listeners that are bound exactly once (map mount / load).
  const handlersRef = useRef({ onSelect, onHover, onClearSelection, onViewportChange, businesses });
  useEffect(() => {
    handlersRef.current = { onSelect, onHover, onClearSelection, onViewportChange, businesses };
  });

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setNotice((current) => (current === message ? null : current));
    }, NOTICE_DURATION_MS);
  }, []);

  // -------------------------------------------------------------------------
  // Map lifecycle — created once, torn down on unmount.
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = mapElRef.current;
    if (!container) return;

    disposedRef.current = false;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: MAP_STYLE_URL,
        center: RWANDA_CENTER,
        zoom: RWANDA_ZOOM,
        maxBounds: RWANDA_MAX_BOUNDS,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        attributionControl: false,
        cooperativeGestures: false,
      });
    } catch (error) {
      // WebGL2 missing: MapLibre throws synchronously from its constructor.
      setMapError(error instanceof Error ? error.message : MAP_FALLBACK_MESSAGE);
      return;
    }

    mapRef.current = map;
    map.addControl(
      new maplibregl.AttributionControl({ compact: true, customAttribution: MAP_ATTRIBUTION })
    );

    const handleError = (event: maplibregl.ErrorEvent) => {
      if (disposedRef.current || loadedRef.current) return;
      setMapError(event.error?.message || MAP_FALLBACK_MESSAGE);
    };
    map.on('error', handleError);

    const handleMoveEnd = () => {
      if (viewportTimerRef.current !== null) window.clearTimeout(viewportTimerRef.current);
      viewportTimerRef.current = window.setTimeout(() => {
        viewportTimerRef.current = null;
        const current = mapRef.current;
        if (!current || disposedRef.current) return;
        const bounds = current.getBounds();
        handlersRef.current.onViewportChange({
          south: bounds.getSouth(),
          west: bounds.getWest(),
          north: bounds.getNorth(),
          east: bounds.getEast(),
        });
      }, VIEWPORT_DEBOUNCE_MS);
    };
    map.on('moveend', handleMoveEnd);

    const handleLoad = () => {
      if (disposedRef.current) return;
      loadedRef.current = true;
      setStyleLoaded(true);
      setMapError(null);

      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: 'geojson',
          data: buildCollection(handlersRef.current.businesses),
          cluster: true,
          clusterRadius: CLUSTER_RADIUS,
          clusterMaxZoom: CLUSTER_MAX_ZOOM,
        });
      }

      if (!map.getLayer(LAYER_CLUSTERS)) {
        map.addLayer({
          id: LAYER_CLUSTERS,
          type: 'circle',
          source: SOURCE_ID,
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': CLUSTER_COLOR,
            'circle-radius': ['step', ['get', 'point_count'], 18, 10, 24, 30, 30],
            'circle-stroke-width': 2,
            'circle-stroke-color': 'rgba(255, 255, 255, 0.2)',
            'circle-opacity': 0.9,
          },
        });
      }

      if (!map.getLayer(LAYER_CLUSTER_COUNT)) {
        map.addLayer({
          id: LAYER_CLUSTER_COUNT,
          type: 'symbol',
          source: SOURCE_ID,
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': CLUSTER_FONT,
            'text-size': 12,
            'text-allow-overlap': true,
          },
          paint: { 'text-color': '#ffffff' },
        });
      }

      if (!map.getLayer(LAYER_POINTS)) {
        map.addLayer({
          id: LAYER_POINTS,
          type: 'circle',
          source: SOURCE_ID,
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': MARKER_COLOR,
            'circle-radius': POINT_RADIUS,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.95,
          },
        });
      }

      if (!map.getLayer(LAYER_SELECTED)) {
        map.addLayer({
          id: LAYER_SELECTED,
          type: 'circle',
          source: SOURCE_ID,
          filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'id'], NO_SELECTION_ID]],
          paint: {
            'circle-color': MARKER_HIGHLIGHT_COLOR,
            'circle-radius': SELECTED_RADIUS,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 1,
          },
        });
      }

      // --- interactions ----------------------------------------------------
      const availableLayers = (ids: string[]) => ids.filter((id) => Boolean(map.getLayer(id)));
      const hitBox = (point: { x: number; y: number }): [maplibregl.PointLike, maplibregl.PointLike] => [
        [point.x - 8, point.y - 8],
        [point.x + 8, point.y + 8],
      ];

      map.on('click', (event) => {
        if (disposedRef.current) return;
        const box = hitBox(event.point);

        const clusterLayers = availableLayers([LAYER_CLUSTERS]);
        if (clusterLayers.length > 0) {
          const cluster = map.queryRenderedFeatures(box, { layers: clusterLayers })[0];
          const clusterId = cluster?.properties?.cluster_id;
          if (cluster && typeof clusterId === 'number') {
            const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
            if (source) {
              void source
                .getClusterExpansionZoom(clusterId)
                .then((zoom) => {
                  const geometry = cluster.geometry;
                  if (disposedRef.current || !mapRef.current || !geometry) return;
                  if (geometry.type !== 'Point') return;
                  map.easeTo({
                    center: geometry.coordinates as [number, number],
                    zoom,
                    duration: prefersReducedMotion() ? 0 : 400,
                  });
                })
                .catch(() => undefined);
            }
            return;
          }
        }

        const pointLayers = availableLayers([LAYER_POINTS, LAYER_SELECTED]);
        if (pointLayers.length > 0) {
          const point = map.queryRenderedFeatures(box, { layers: pointLayers })[0];
          const id = point?.properties?.id;
          if (typeof id === 'string') {
            handlersRef.current.onSelect(id);
            return;
          }
        }

        handlersRef.current.onClearSelection();
      });

      const cursorLayers = availableLayers([LAYER_CLUSTERS, LAYER_POINTS, LAYER_SELECTED]);
      if (cursorLayers.length > 0) {
        const handleEnter = (event: MapLayerMouseEvent) => {
          map.getCanvas().style.cursor = 'pointer';
          const id = event.features?.[0]?.properties?.id;
          if (typeof id === 'string') handlersRef.current.onHover(id);
        };
        const handleLeave = () => {
          map.getCanvas().style.cursor = '';
          handlersRef.current.onHover(null);
        };
        map.on('mouseenter', cursorLayers, handleEnter);
        map.on('mouseleave', cursorLayers, handleLeave);
      }
    };

    map.once('load', handleLoad);

    return () => {
      disposedRef.current = true;
      if (viewportTimerRef.current !== null) {
        window.clearTimeout(viewportTimerRef.current);
        viewportTimerRef.current = null;
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      locateMarkerRef.current?.remove();
      locateMarkerRef.current = null;
      loadedRef.current = false;
      map.off('error', handleError);
      map.off('moveend', handleMoveEnd);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // -------------------------------------------------------------------------
  // Source data — only businesses with a real, precise location become points.
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    source?.setData(buildCollection(businesses));
  }, [businesses]);

  // -------------------------------------------------------------------------
  // Selection sync — fly to the selected pin (also on focusNonce bumps).
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const business = handlersRef.current.businesses.find((item) => item.id === selectedId);
    if (!business || !hasPreciseLocation(business)) return;
    const { latitude, longitude } = business;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return;

    const wideScreen = window.innerWidth >= 1024;
    map.easeTo({
      center: [longitude, latitude],
      zoom: Math.max(map.getZoom(), 14),
      duration: prefersReducedMotion() ? 0 : 600,
      // Keep the detail panel from covering the pin on wide screens.
      padding: { top: 80, bottom: 80, left: 80, right: wideScreen ? 420 : 80 },
    });
  }, [selectedId, focusNonce]);

  // -------------------------------------------------------------------------
  // Selection + hover paint/filter sync.
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    if (!map.getLayer(LAYER_POINTS) || !map.getLayer(LAYER_SELECTED)) return;

    map.setFilter(
      LAYER_POINTS,
      selectedId
        ? ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], selectedId]]
        : ['!', ['has', 'point_count']]
    );
    map.setFilter(
      LAYER_SELECTED,
      selectedId
        ? ['all', ['!', ['has', 'point_count']], ['==', ['get', 'id'], selectedId]]
        : ['all', ['!', ['has', 'point_count']], ['==', ['get', 'id'], NO_SELECTION_ID]]
    );

    const hoverId = hoveredId ?? NO_SELECTION_ID;
    map.setPaintProperty(LAYER_POINTS, 'circle-radius', [
      'case',
      ['==', ['get', 'id'], hoverId],
      POINT_HOVER_RADIUS,
      POINT_RADIUS,
    ]);
    map.setPaintProperty(LAYER_POINTS, 'circle-color', [
      'case',
      ['==', ['get', 'id'], hoverId],
      MARKER_HIGHLIGHT_COLOR,
      MARKER_COLOR,
    ]);
    map.setPaintProperty(LAYER_SELECTED, 'circle-radius', [
      'case',
      ['==', ['get', 'id'], hoverId],
      SELECTED_HOVER_RADIUS,
      SELECTED_RADIUS,
    ]);
  }, [selectedId, hoveredId]);

  // -------------------------------------------------------------------------
  // Fullscreen tracking for the custom control.
  // -------------------------------------------------------------------------
  useEffect(() => {
    const handleChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleChange);
    handleChange();
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  // -------------------------------------------------------------------------
  // Floating control actions.
  // -------------------------------------------------------------------------
  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) {
      showNotice('Location is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const map = mapRef.current;
        if (!map || disposedRef.current) return;
        const center: [number, number] = [position.coords.longitude, position.coords.latitude];
        locateMarkerRef.current?.remove();
        locateMarkerRef.current = new maplibregl.Marker({ color: '#34d399' })
          .setLngLat(center)
          .addTo(map);
        map.easeTo({
          center,
          zoom: Math.max(map.getZoom(), 14),
          duration: prefersReducedMotion() ? 0 : 600,
        });
      },
      () => showNotice('Location unavailable — permission denied or no fix.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [showNotice]);

  const handleReset = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    locateMarkerRef.current?.remove();
    locateMarkerRef.current = null;
    map.easeTo({
      center: RWANDA_CENTER,
      zoom: RWANDA_ZOOM,
      duration: prefersReducedMotion() ? 0 : 600,
    });
  }, []);

  const handleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement === container) {
        void document.exitFullscreen();
      } else {
        void container.requestFullscreen().catch(() => {
          showNotice('Fullscreen was blocked by the browser.');
        });
      }
    } catch {
      showNotice('Fullscreen is not available in this browser.');
    }
  }, [showNotice]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div
      ref={containerRef}
      className={cn('relative h-full w-full overflow-hidden bg-[#04070c]', className)}
    >
      <div ref={mapElRef} className="absolute inset-0 h-full w-full" />

      {/* Vignette: above the map, below the controls, never blocks pointer input. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(4,7,12,0.5))]"
      />

      {loading && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-30 h-0.5 overflow-hidden bg-white/5"
        >
          <div className="h-full w-full animate-pulse bg-gradient-to-r from-emerald-400 via-emerald-300 to-cyan-400" />
        </div>
      )}

      {!styleLoaded && !mapError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <p className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs tracking-wide text-white/70 backdrop-blur-md">
            Loading map…
          </p>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
          <div className="max-w-sm rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-md">
            <p className="text-sm leading-6 text-white/75">{MAP_FALLBACK_MESSAGE}</p>
          </div>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="absolute bottom-14 left-3 z-20 max-w-[calc(100%-6rem)] rounded-xl border border-white/15 bg-black/60 px-3.5 py-2 text-xs leading-5 text-white/85 backdrop-blur-md"
        >
          {notice}
        </p>
      )}

      <MapControls
        onToggleView={onToggleView}
        filtersOpen={filtersOpen}
        onToggleFilters={onToggleFilters}
        onLocate={handleLocate}
        onReset={handleReset}
        onFullscreen={handleFullscreen}
        isFullscreen={isFullscreen}
        className="absolute right-3 top-3 z-20"
      />
    </div>
  );
}

export default FindMap;
