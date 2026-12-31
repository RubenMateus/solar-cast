"use client";

import { LocateFixed, Plus, Trash2 } from "lucide-react";
import { startTransition, useActionState, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { MAX_SECTIONS, type PanelSection, type Settings, type SettingsError, type SettingsInput } from "@/lib/settings";
import { save } from "./actions";

type SectionInput = SettingsInput["sections"][number];

type Typed = (value: number | string) => string;

function sectionInput(typed: Typed, section?: PanelSection): SectionInput {
  const show = (value: number | undefined) => (value === undefined ? "" : typed(value));
  return {
    name: section?.name ?? "",
    peakKw: show(section?.peakKw),
    azimuth: show(section?.azimuth ?? 180),
    tilt: show(section?.tilt),
    // Rounded because 0.57 * 100 is 56.99999999999999.
    efficiency: show(Math.round((section?.efficiency ?? 0.85) * 1000) / 10),
  };
}

export function SettingsForm({ saved }: { saved: Settings | null }) {
  const { t: { settings: t }, typed } = useLanguage();
  const show = (value: number | null | undefined) => (value == null ? "" : typed(value));
  const message = (error?: SettingsError) => error && fill(t.errors[error], { max: MAX_SECTIONS });
  const [result, action, saving] = useActionState(save, null);
  const [home, setHome] = useState({
    place: saved?.place ?? t.home,
    latitude: show(saved?.latitude),
    longitude: show(saved?.longitude),
    inverterKw: show(saved?.inverterKw),
    batteryKwh: show(saved?.batteryKwh),
    importPrice: show(saved?.importPrice),
    exportPrice: show(saved?.exportPrice),
  });
  const nextId = useRef(saved?.sections.length ?? 1);
  const [sections, setSections] = useState(() =>
    (saved?.sections ?? [undefined]).map((section, id) => ({ id, values: sectionInput(typed, section) })));
  const form = useRef<HTMLFormElement>(null);
  const errors = result && "errors" in result ? result.errors : {};

  // The fields can be used before the page's scripts load, and React doesn't hear about that.
  useLayoutEffect(() => {
    const shown = new FormData(form.current!);
    const read = <T extends object>(values: T, prefix = "") =>
      Object.fromEntries(Object.keys(values).map((name) => [name, shown.get(prefix + name)])) as T;
    setHome((home) => read(home));
    setSections((all) => all.map(({ id, values }) => ({ id, values: read(values, `sections.${id}.`) })));
  }, []);

  useEffect(() => {
    if (result && "errors" in result) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  const homeField = (name: keyof typeof home) => ({
    name, value: home[name], error: message(errors[name]),
    onChange: (value: string) => setHome((h) => ({ ...h, [name]: value })),
  });
  const changeSection = (id: number, name: keyof SectionInput, value: string) =>
    setSections((all) => all.map((s) => (s.id === id ? { ...s, values: { ...s.values, [name]: value } } : s)));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    startTransition(() => action({ ...home, timezone, sections: sections.map((s) => s.values) }));
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-3.5">
      <h2 className="px-4 text-xl font-semibold">{t.title}</h2>

      <Card>
        <CardHeader>
          <CardTitle><h3>{t.panels}</h3></CardTitle>
          <CardDescription>{t.panelsIntro}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {sections.map(({ id, values }, i) => {
            const field = (name: keyof SectionInput) => ({
              name: `sections.${id}.${name}`, value: values[name], error: message(errors[`sections.${i}.${name}`]),
              onChange: (value: string) => changeSection(id, name, value),
            });
            return (
              <fieldset key={id} className="grid gap-4 not-first:border-t not-first:pt-6 sm:grid-cols-2">
                <legend className="sr-only">{fill(t.group, { number: i + 1 })}</legend>
                <Field {...field("name")} label={t.name} placeholder={t.sectionExample} />
                <Field {...field("peakKw")} label={t.power} numeric hint={t.powerHint} />
                <Field {...field("azimuth")} label={t.direction} numeric hint={t.directionHint} />
                <Field {...field("tilt")} label={t.tilt} numeric hint={t.tiltHint} />
                <Field {...field("efficiency")} label={t.efficiency} numeric hint={t.efficiencyHint} />
                {sections.length > 1 && (
                  <Button type="button" variant="ghost" className="h-11 justify-self-start sm:self-center"
                    onClick={() => setSections((all) => all.filter((s) => s.id !== id))}>
                    <Trash2 aria-hidden /> {fill(t.remove, { name: values.name || fill(t.group, { number: i + 1 }) })}
                  </Button>
                )}
              </fieldset>
            );
          })}
          {errors.sections && <p className="text-destructive">{message(errors.sections)}</p>}
          {sections.length < MAX_SECTIONS && (
            <Button type="button" variant="outline" className="h-11 justify-self-start"
              onClick={() => setSections((all) => [...all, { id: nextId.current++, values: sectionInput(typed) }])}>
              <Plus aria-hidden /> {t.addGroup}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle><h3>{t.inverterAndBattery}</h3></CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("inverterKw")} label={t.inverter} numeric hint={t.inverterHint} />
          <Field {...homeField("batteryKwh")} label={t.battery} numeric hint={t.batteryHint} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle><h3>{t.location}</h3></CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("place")} label={t.name} />
          <Locate onFound={(latitude, longitude) => setHome((h) => ({ ...h, latitude: typed(latitude), longitude: typed(longitude) }))} />
          <Field {...homeField("latitude")} label={t.latitude} numeric />
          <Field {...homeField("longitude")} label={t.longitude} numeric hint={t.longitudeHint} />
        </CardContent>
      </Card>

      {/* The history page links here. */}
      <Card id="prices" className="scroll-mt-4">
        <CardHeader>
          <CardTitle><h3>{t.prices}</h3></CardTitle>
          <CardDescription>{t.pricesIntro}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("importPrice")} label={t.importPrice} numeric />
          <Field {...homeField("exportPrice")} label={t.exportPrice} numeric />
        </CardContent>
      </Card>

      {result && (
        <Alert variant="destructive">
          <AlertDescription>{"notSaved" in result ? t.notSaved : t.checkFields}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={saving} className="h-11 text-base">{saving ? t.saving : t.save}</Button>
    </form>
  );
}

function Field({ label, name, value, onChange, error, hint, numeric, placeholder }: {
  label: string; name: string; value: string; onChange: (value: string) => void;
  error?: string; hint?: string; numeric?: boolean; placeholder?: string;
}) {
  const note = error ?? hint;
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      {/* Phones' decimal keypads have no minus key, so coordinates get the full keyboard. */}
      <Input id={name} name={name} value={value} placeholder={placeholder} autoComplete="off" className="h-11"
        inputMode={numeric && name !== "latitude" && name !== "longitude" ? "decimal" : undefined}
        aria-invalid={error ? true : undefined} aria-describedby={note ? `${name}-note` : undefined}
        onChange={(event) => onChange(event.target.value)} />
      {note && <p id={`${name}-note`} className={error ? "text-destructive" : "text-muted-foreground"}>{note}</p>}
    </div>
  );
}

function Locate({ onFound }: { onFound: (latitude: string, longitude: string) => void }) {
  const { t: { settings: t } } = useLanguage();
  const [status, setStatus] = useState<"idle" | "looking" | "failed">("idle");
  function locate() {
    if (!navigator.geolocation) return setStatus("failed");
    setStatus("looking");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Three decimals is about 100 m, which is plenty for weather.
        onFound(coords.latitude.toFixed(3), coords.longitude.toFixed(3));
        setStatus("idle");
      },
      () => setStatus("failed"),
      { timeout: 15_000 },
    );
  }
  return (
    <div className="grid content-start gap-1.5 sm:pt-5">
      <Button type="button" variant="outline" className="h-11" disabled={status === "looking"} onClick={locate}>
        <LocateFixed aria-hidden /> {status === "looking" ? t.locating : t.locate}
      </Button>
      {status === "failed" && <p role="status" className="text-destructive">{t.locateFailed}</p>}
    </div>
  );
}
