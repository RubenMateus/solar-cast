export const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** "10:00–13:00". The word joiner (U+2060) keeps it on one line. */
export const hourRange = ({ from, to }: { from: number; to: number }) => `${hourLabel(from)}–\u2060${hourLabel(to)}`;
