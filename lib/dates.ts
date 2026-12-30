export const dateLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00Z`));

export const longDate = (date: string) => dateLabel(date, { weekday: "long", day: "numeric", month: "long" });

export const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
