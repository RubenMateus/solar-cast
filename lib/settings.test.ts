import { describe, expect, it } from "vitest";
import { parseSettings, type SettingsInput } from "./settings";

const input: SettingsInput = {
  place: " Lisbon ", latitude: "38.72", longitude: "-9.14", timezone: "Europe/Lisbon",
  inverterKw: "5", batteryKwh: "", importPrice: "0,1658", exportPrice: "",
  sections: [{ name: "South roof", peakKw: "3,21", azimuth: "180", tilt: "15", efficiency: "85" }],
};
const errorsOf = (change: Partial<SettingsInput>) => {
  const result = parseSettings({ ...input, ...change });
  return "errors" in result ? result.errors : {};
};

describe("parseSettings", () => {
  it("reads a filled form, with decimal commas and empty optional fields", () => {
    expect(parseSettings(input)).toEqual({
      settings: {
        place: "Lisbon", latitude: 38.72, longitude: -9.14, timezone: "Europe/Lisbon",
        inverterKw: 5, batteryKwh: null, importPrice: 0.1658, exportPrice: null,
        sections: [{ name: "South roof", peakKw: 3.21, azimuth: 180, tilt: 15, efficiency: 0.85 }],
      },
    });
  });
  it("treats 360° as north", () => {
    const result = parseSettings({ ...input, sections: [{ ...input.sections[0], azimuth: "360" }] });
    expect("settings" in result && result.settings.sections[0].azimuth).toBe(0);
  });
  it.each<[string, Partial<SettingsInput>]>([
    ["place", { place: "  " }],
    ["latitude", { latitude: "" }],
    ["latitude", { latitude: "91" }],
    ["longitude", { longitude: "abc" }],
    ["inverterKw", { inverterKw: "0" }],
    ["batteryKwh", { batteryKwh: "-1" }],
    ["importPrice", { importPrice: "16,58" }],
    ["sections", { sections: [] }],
    ["sections", { sections: Array(11).fill(input.sections[0]) }],
    ["sections.0.peakKw", { sections: [{ ...input.sections[0], peakKw: "0" }] }],
    ["sections.0.tilt", { sections: [{ ...input.sections[0], tilt: "100" }] }],
    ["sections.0.efficiency", { sections: [{ ...input.sections[0], efficiency: "0.85" }] }],
  ])("explains a bad %s (%o)", (field, change) => {
    expect(Object.keys(errorsOf(change))).toEqual([field]);
  });
  it("falls back to UTC for an unknown time zone", () => {
    const result = parseSettings({ ...input, timezone: "Mars/Base" });
    expect("settings" in result && result.settings.timezone).toBe("UTC");
  });
  it("refuses input that isn't shaped like the form", () => {
    expect("errors" in parseSettings(null)).toBe(true);
    expect("errors" in parseSettings({ sections: [null] })).toBe(true);
  });
});
