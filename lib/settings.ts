import type { SupabaseClient } from "@supabase/supabase-js";
import type { Messages } from "./i18n/messages/en";

export type PanelSection = {
  name: string;
  peakKw: number;
  /** Compass direction the panels face: 0 north, 90 east, 180 south, 270 west. */
  azimuth: number;
  tilt: number;
  /** 0 to 1. */
  efficiency: number;
};

export type Settings = {
  place: string;
  latitude: number;
  longitude: number;
  timezone: string;
  inverterKw: number;
  /** Null without a battery. */
  batteryKwh: number | null;
  /** Euros per kWh. */
  importPrice: number | null;
  exportPrice: number | null;
  sections: PanelSection[];
};

/** The form's values, exactly as typed. Efficiency is in percent. */
export type SettingsInput = Record<Exclude<keyof Settings, "sections">, string> & {
  sections: Record<keyof PanelSection, string>[];
};

export type SettingsError = keyof Messages["settings"]["errors"];

/** What's wrong by field, such as "latitude" or "sections.0.tilt". */
export type SettingsErrors = Record<string, SettingsError>;

export const MAX_SECTIONS = 10;

export function parseSettings(input: unknown): { settings: Settings } | { errors: SettingsErrors } {
  const errors: SettingsErrors = {};
  const form = asRecord(input);

  const text = (source: Record<string, unknown>, key: string, path: string, problem: SettingsError) => {
    const value = typeof source[key] === "string" ? source[key].trim() : "";
    if (!value || value.length > 100) errors[path] = problem;
    return value;
  };
  const number = (source: Record<string, unknown>, key: string, path: string, min: number, max: number, problem: SettingsError) => {
    // Accepts "3,21" as well as "3.21".
    const raw = typeof source[key] === "string" ? source[key].trim().replace(",", ".") : "";
    const value = raw === "" ? NaN : Number(raw);
    if (!(value >= min && value <= max)) errors[path] = problem;
    return value;
  };
  const optional = (key: string, min: number, max: number, problem: SettingsError) => {
    const raw = form[key];
    return typeof raw === "string" && raw.trim() !== "" ? number(form, key, key, min, max, problem) : null;
  };

  const sections = Array.isArray(form.sections) ? form.sections : [];
  if (sections.length < 1) errors.sections = "noSections";
  if (sections.length > MAX_SECTIONS) errors.sections = "tooManySections";

  const settings: Settings = {
    place: text(form, "place", "place", "place"),
    latitude: number(form, "latitude", "latitude", -90, 90, "latitude"),
    longitude: number(form, "longitude", "longitude", -180, 180, "longitude"),
    timezone: validTimezone(form.timezone),
    inverterKw: number(form, "inverterKw", "inverterKw", 0.1, 1000, "inverterKw"),
    batteryKwh: optional("batteryKwh", 0.1, 1000, "batteryKwh"),
    importPrice: optional("importPrice", 0, 2, "price"),
    exportPrice: optional("exportPrice", 0, 2, "price"),
    sections: sections.map((item, i) => {
      const section = asRecord(item);
      const at = `sections.${i}.`;
      return {
        name: text(section, "name", `${at}name`, "name"),
        peakKw: number(section, "peakKw", `${at}peakKw`, 0.01, 1000, "peakKw"),
        azimuth: number(section, "azimuth", `${at}azimuth`, 0, 360, "azimuth") % 360,
        tilt: number(section, "tilt", `${at}tilt`, 0, 90, "tilt"),
        efficiency: number(section, "efficiency", `${at}efficiency`, 30, 100, "efficiency") / 100,
      };
    }),
  };
  return Object.keys(errors).length > 0 ? { errors } : { settings };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function validTimezone(value: unknown): string {
  try {
    if (typeof value === "string" && value) return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    // Unknown name.
  }
  return "UTC";
}

/** The signed-in user's settings, or null if nothing is saved yet. */
export async function loadSettings(supabase: SupabaseClient, userId: string): Promise<Settings | null> {
  const { data, error } = await supabase
    .from("homes")
    .select("*, panel_sections(*)")
    .eq("user_id", userId)
    .order("position", { referencedTable: "panel_sections" })
    .maybeSingle();
  if (error) throw new Error(`Could not load settings: ${error.message}`);
  return data && toSettings(data);
}

/** A row of the homes table together with its panel_sections. */
type HomeRow = {
  place: string; latitude: number; longitude: number; timezone: string;
  inverter_kw: number; battery_kwh: number | null; import_price: number | null; export_price: number | null;
  panel_sections: { name: string; peak_kw: number; azimuth: number; tilt: number; efficiency: number }[];
};

export function toSettings(home: HomeRow): Settings {
  return {
    place: home.place,
    latitude: home.latitude,
    longitude: home.longitude,
    timezone: home.timezone,
    inverterKw: home.inverter_kw,
    batteryKwh: home.battery_kwh,
    importPrice: home.import_price,
    exportPrice: home.export_price,
    sections: home.panel_sections.map((s) => ({
      name: s.name, peakKw: s.peak_kw, azimuth: s.azimuth, tilt: s.tilt, efficiency: s.efficiency,
    })),
  };
}

export async function saveSettings(supabase: SupabaseClient, s: Settings): Promise<void> {
  const { error } = await supabase.rpc("save_settings", {
    home: {
      place: s.place, latitude: s.latitude, longitude: s.longitude, timezone: s.timezone,
      inverter_kw: s.inverterKw, battery_kwh: s.batteryKwh, import_price: s.importPrice, export_price: s.exportPrice,
    },
    sections: s.sections.map((p) => ({
      name: p.name, peak_kw: p.peakKw, azimuth: p.azimuth, tilt: p.tilt, efficiency: p.efficiency,
    })),
  });
  if (error) throw new Error(`Could not save settings: ${error.message}`);
}
