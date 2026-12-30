import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun, type LucideIcon } from "lucide-react";
import type { Weather } from "@/lib/weather";

const ICONS: Record<Weather, [LucideIcon, string]> = {
  clear: [Sun, "Sunny"],
  partly: [CloudSun, "Partly cloudy"],
  cloudy: [Cloud, "Cloudy"],
  fog: [CloudFog, "Fog"],
  rain: [CloudRain, "Rain"],
  snow: [CloudSnow, "Snow"],
  storm: [CloudLightning, "Thunderstorm"],
};

export const weatherLabel = (weather: Weather) => ICONS[weather][1];

export function WeatherIcon({ weather, className }: { weather: Weather; className?: string }) {
  const [Icon, label] = ICONS[weather];
  return <Icon role="img" aria-label={label} className={className} />;
}
