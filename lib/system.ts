import type { Settings } from "./settings";

/** Shown to visitors who haven't saved their own setup yet. */
export const exampleSettings: Settings = {
  place: "Lisbon",
  latitude: 38.72,
  longitude: -9.14,
  timezone: "Europe/Lisbon",
  inverterKw: 5,
  batteryKwh: null,
  importPrice: null,
  exportPrice: null,
  sections: [{ name: "South roof", peakKw: 3.21, azimuth: 180, tilt: 15, efficiency: 0.85 }],
};
