"use client";

import { LocateFixed, Plus, Trash2 } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_SECTIONS, type PanelSection, type Settings, type SettingsInput } from "@/lib/settings";
import { save } from "./actions";

type SectionInput = SettingsInput["sections"][number];

const show = (value: number | null | undefined) => (value == null ? "" : String(value));

function sectionInput(section?: PanelSection): SectionInput {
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
  const [result, action, saving] = useActionState(save, null);
  const [home, setHome] = useState({
    place: saved?.place ?? "Home",
    latitude: show(saved?.latitude),
    longitude: show(saved?.longitude),
    inverterKw: show(saved?.inverterKw),
    batteryKwh: show(saved?.batteryKwh),
    importPrice: show(saved?.importPrice),
    exportPrice: show(saved?.exportPrice),
  });
  const nextId = useRef(saved?.sections.length ?? 1);
  const [sections, setSections] = useState(() =>
    (saved?.sections ?? [undefined]).map((section, id) => ({ id, values: sectionInput(section) })));
  const form = useRef<HTMLFormElement>(null);
  const errors = result && "errors" in result ? result.errors : {};

  useEffect(() => {
    if (result && "errors" in result) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  const homeField = (name: keyof typeof home) => ({
    name, value: home[name], error: errors[name],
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
      <h2 className="text-xl font-semibold">Your setup</h2>

      <Card>
        <CardHeader>
          <CardTitle><h3>Panels</h3></CardTitle>
          <CardDescription>Add one group for each direction your panels face.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {sections.map(({ id, values }, i) => {
            const field = (name: keyof SectionInput) => ({
              name: `sections.${id}.${name}`, value: values[name], error: errors[`sections.${i}.${name}`],
              onChange: (value: string) => changeSection(id, name, value),
            });
            return (
              <fieldset key={id} className="grid gap-4 not-first:border-t not-first:pt-6 sm:grid-cols-2">
                <legend className="sr-only">Panel group {i + 1}</legend>
                <Field {...field("name")} label="Name" placeholder="South roof" />
                <Field {...field("peakKw")} label="Power (kWp)" numeric hint="Number of panels × watts each ÷ 1000" />
                <Field {...field("azimuth")} label="Direction (°)" numeric hint="North 0, east 90, south 180, west 270" />
                <Field {...field("tilt")} label="Tilt (°)" numeric hint="Flat 0, vertical 90" />
                <Field {...field("efficiency")} label="Efficiency (%)" numeric hint="85 suits most homes" />
                {sections.length > 1 && (
                  <Button type="button" variant="ghost" className="h-11 justify-self-start sm:self-center"
                    onClick={() => setSections((all) => all.filter((s) => s.id !== id))}>
                    <Trash2 aria-hidden /> Remove {values.name || `group ${i + 1}`}
                  </Button>
                )}
              </fieldset>
            );
          })}
          {errors.sections && <p className="text-destructive">{errors.sections}</p>}
          {sections.length < MAX_SECTIONS && (
            <Button type="button" variant="outline" className="h-11 justify-self-start"
              onClick={() => setSections((all) => [...all, { id: nextId.current++, values: sectionInput() }])}>
              <Plus aria-hidden /> Add another direction
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle><h3>Inverter and battery</h3></CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("inverterKw")} label="Inverter power (kW)" numeric hint="The most it can deliver at once" />
          <Field {...homeField("batteryKwh")} label="Battery size (kWh)" numeric hint="Leave empty if you have none" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle><h3>Location</h3></CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("place")} label="Name" />
          <Locate onFound={(latitude, longitude) => setHome((h) => ({ ...h, latitude, longitude }))} />
          <Field {...homeField("latitude")} label="Latitude" numeric />
          <Field {...homeField("longitude")} label="Longitude" numeric hint="Negative is west" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle><h3>Electricity prices</h3></CardTitle>
          <CardDescription>Optional. They’ll be used to work out your savings.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field {...homeField("importPrice")} label="You pay (€ per kWh)" numeric />
          <Field {...homeField("exportPrice")} label="You’re paid (€ per kWh)" numeric />
        </CardContent>
      </Card>

      {result && (
        <Alert variant="destructive">
          <AlertDescription>{"problem" in result ? result.problem : "Some fields need another look."}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={saving} className="h-11 text-base">{saving ? "Saving…" : "Save setup"}</Button>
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
        <LocateFixed aria-hidden /> {status === "looking" ? "Finding you…" : "Use where I am now"}
      </Button>
      {status === "failed" && <p role="status" className="text-destructive">Your location isn’t available. Type it in below.</p>}
    </div>
  );
}
