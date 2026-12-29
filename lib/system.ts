import type { SolarSystem } from "./forecast";

function coordinate(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${name} must be a number`);
  return value;
}

/** The one roof the app knows about, until the setup page replaces it. */
export function getSystem(): SolarSystem & { name: string; place: string } {
  return {
    name: "South roof",
    place: process.env.SOLAR_PLACE || "Lisbon",
    peakKw: 3.21,
    azimuth: 180,
    tilt: 15,
    efficiency: 0.85,
    inverterKw: 5,
    latitude: coordinate("SOLAR_LATITUDE", 38.72),
    longitude: coordinate("SOLAR_LONGITUDE", -9.14),
  };
}
