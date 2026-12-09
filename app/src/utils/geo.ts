export type LatLng = { latitude: number; longitude: number };

/** Kathmandu — default map center for Nepal land parcels. */
export const NEPAL_DEFAULT_CENTER: LatLng = {
  latitude: 27.7172,
  longitude: 85.324,
};

/** Parse stored GPS text like "27.7172, 85.3240" or "27.7172 85.3240". */
export function parseGps(value: unknown): LatLng | null {
  if (value == null || value === '') return null;
  if (typeof value === 'object' && value !== null) {
    const o = value as Record<string, unknown>;
    const lat = Number(o.latitude ?? o.lat);
    const lng = Number(o.longitude ?? o.lng ?? o.lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { latitude: lat, longitude: lng };
    }
  }
  const text = String(value).trim();
  const m = text.match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export function formatGps(point: LatLng): string {
  return `${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`;
}
