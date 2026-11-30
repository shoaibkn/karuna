export type LatLng = { lat: number; lng: number };
export type Bounds = { ne: LatLng; sw: LatLng };

const EARTH_RADIUS_KM = 6371;
const KM_PER_DEGREE_LAT = 110.574;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function kmPerDegreeLng(lat: number): number {
  return KM_PER_DEGREE_LAT * Math.cos(toRadians(lat));
}

/**
 * Deterministic offset applied to a real coordinate before it is shown to the
 * public. Same input always yields the same output, so a fuzzed pin does not
 * jitter between renders, and it stays within roughly `radiusMeters`.
 */
export function fuzzGeo(point: LatLng, radiusMeters = 250): LatLng {
  const seed = Math.abs(Math.sin(point.lat * 12.9898 + point.lng * 78.233) * 43758.5453);
  const magnitude = (seed % 1) * radiusMeters;
  const bearing = ((seed * 7.13) % 1) * 2 * Math.PI;

  const dLat = (magnitude * Math.cos(bearing)) / 1000 / KM_PER_DEGREE_LAT;
  const dLng = (magnitude * Math.sin(bearing)) / 1000 / kmPerDegreeLng(point.lat);

  return { lat: point.lat + dLat, lng: point.lng + dLng };
}

export function boundsFromCenter(center: LatLng, radiusKm: number): Bounds {
  const dLat = radiusKm / KM_PER_DEGREE_LAT;
  const dLng = radiusKm / kmPerDegreeLng(center.lat);

  return {
    ne: { lat: center.lat + dLat, lng: center.lng + dLng },
    sw: { lat: center.lat - dLat, lng: center.lng - dLng },
  };
}

export function centerOfBounds(bounds: Bounds): LatLng {
  return {
    lat: (bounds.ne.lat + bounds.sw.lat) / 2,
    lng: (bounds.ne.lng + bounds.sw.lng) / 2,
  };
}

export function isWithinBounds(point: LatLng, bounds: Bounds): boolean {
  const latOk = point.lat <= bounds.ne.lat && point.lat >= bounds.sw.lat;
  const lngOk =
    bounds.ne.lng >= bounds.sw.lng
      ? point.lng <= bounds.ne.lng && point.lng >= bounds.sw.lng
      : point.lng <= bounds.ne.lng || point.lng >= bounds.sw.lng;
  return latOk && lngOk;
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}
