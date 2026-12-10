/**
 * MapLibre worker bootstrap.
 *
 * Vite serves ESM modules, but MapLibre still runs its tile/geojson work in a
 * Web Worker. The official OpenFreeMap + Vite integration points MapLibre at
 * the worker bundle URL Vite emits for `?worker&url`
 * (https://openfreemap.org/quick_start/).
 *
 * Import this module once, before any `new maplibregl.Map(...)` — FindMap.tsx
 * does it at the top of the file.
 */
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

setWorkerUrl(workerUrl);
