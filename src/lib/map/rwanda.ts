/**
 * Rwanda geography helpers for Kora Find.
 *
 * The coordinate check uses a generous bounding box around the country — it
 * rejects clearly wrong values (0,0 or another continent) without pretending
 * to be a precise border polygon.
 */

/** Bounding box around Rwanda: [south, west, north, east]. */
export const RWANDA_BOUNDS = {
  south: -2.95,
  west: 28.75,
  north: -1.0,
  east: 31.0,
} as const;

export function isInsideRwanda(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  return (
    latitude >= RWANDA_BOUNDS.south &&
    latitude <= RWANDA_BOUNDS.north &&
    longitude >= RWANDA_BOUNDS.west &&
    longitude <= RWANDA_BOUNDS.east
  );
}

export interface CoordinateProblem {
  ok: boolean;
  message: string | null;
}

/** Validates a pair of coordinates before they are saved to the database. */
export function validateCoordinates(
  latitude: number,
  longitude: number
): CoordinateProblem {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return { ok: false, message: 'Enter a latitude and a longitude as numbers.' };
  }
  if (latitude < -90 || latitude > 90) {
    return { ok: false, message: 'Latitude must be between -90 and 90.' };
  }
  if (longitude < -180 || longitude > 180) {
    return { ok: false, message: 'Longitude must be between -180 and 180.' };
  }
  if (!isInsideRwanda(latitude, longitude)) {
    return {
      ok: false,
      message: 'That point is outside Rwanda. Drop the pin inside the country.',
    };
  }
  return { ok: true, message: null };
}

export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

/** The 30 districts of Rwanda, grouped by province for the filter dropdown. */
export const RWANDA_DISTRICT_GROUPS: { province: string; districts: string[] }[] = [
  {
    province: 'Kigali City',
    districts: ['Gasabo', 'Kicukiro', 'Nyarugenge'],
  },
  {
    province: 'Southern Province',
    districts: [
      'Bugesera',
      'Gisagara',
      'Huye',
      'Kamonyi',
      'Muhanga',
      'Nyamagabe',
      'Nyanza',
      'Nyaruguru',
      'Ruhango',
    ],
  },
  {
    province: 'Western Province',
    districts: [
      'Karongi',
      'Nyabihu',
      'Ngororero',
      'Nyamasheke',
      'Rubavu',
      'Rusizi',
      'Rutsiro',
    ],
  },
  {
    province: 'Northern Province',
    districts: ['Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo'],
  },
  {
    province: 'Eastern Province',
    districts: [
      'Gatsibo',
      'Kayonza',
      'Kirehe',
      'Ngoma',
      'Nyagatare',
      'Rwamagana',
    ],
  },
];

export const RWANDA_DISTRICTS: string[] = RWANDA_DISTRICT_GROUPS.flatMap(
  (group) => group.districts
);

/** Match a free-text district value from the database against the list. */
export function normaliseDistrict(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim().toLowerCase();
  const match = RWANDA_DISTRICTS.find((district) => district.toLowerCase() === trimmed);
  return match ?? '';
}
