import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/lib/i18n/client";
import type { Weather } from "@/lib/weather";

const ICONS: Record<Weather, LucideIcon> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

export function WeatherIcon({ weather, className }: { weather: Weather; className?: string }) {
  const { t } = useLanguage();
  const Icon = ICONS[weather];
  return <Icon role="img" aria-label={t.weather[weather]} className={className} />;
}
