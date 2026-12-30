export type PanelId = "summary" | "week" | "hours" | "production";

/**
 * Which cards go in the left column, the right column, and full width below them.
 * Phones have a single column, and show the three after each other.
 */
export type Layout = [left: PanelId[], right: PanelId[], wide: PanelId[]];

export const DEFAULT_LAYOUT: Layout = [["summary", "week"], ["hours"], ["production"]];
export const LAYOUT_COOKIE = "panel-layout";

/** As kept in the cookie: "summary.week_hours_production". */
export const formatLayout = (layout: Layout) => layout.map((zone) => zone.join(".")).join("_");

/** Reads the cookie. Cards it doesn't mention, such as ones added to the app later, go to their usual place. */
export function parseLayout(value: string | undefined): Layout {
  const zones = (value ?? "").split("_");
  const seen = new Set<PanelId>();
  const layout = DEFAULT_LAYOUT.map((_, zone) =>
    (zones[zone] ?? "").split(".").filter((id): id is PanelId => {
      const known = DEFAULT_LAYOUT.flat().includes(id as PanelId) && !seen.has(id as PanelId);
      if (known) seen.add(id as PanelId);
      return known;
    })) as Layout;
  return layout.map((zone, i) => [...zone, ...DEFAULT_LAYOUT[i].filter((id) => !seen.has(id))]) as Layout;
}

export const only = (layout: Layout, shown: PanelId[]) =>
  layout.map((zone) => zone.filter((id) => shown.includes(id))) as Layout;

export const zoneOf = (layout: Layout, id: PanelId) => layout.findIndex((zone) => zone.includes(id));

/** Puts a card at a place in a zone, counted without the card itself. */
export function place(layout: Layout, id: PanelId, zone: number, index: number): Layout {
  const next = layout.map((ids) => ids.filter((other) => other !== id)) as Layout;
  next[zone].splice(index, 0, id);
  return next;
}

/** Puts a card at a place in the single column of a phone. The zones keep their sizes. */
export function placeInColumn(layout: Layout, id: PanelId, index: number): Layout {
  const ids = layout.flat().filter((other) => other !== id);
  ids.splice(index, 0, id);
  return layout.map((zone) => ids.splice(0, zone.length)) as Layout;
}

/** Puts a card in the gap before the card at `index` of a zone, with the dragged card itself still counted. */
export function drop(layout: Layout, id: PanelId, zone: number, index: number, columns: boolean): Layout {
  if (columns) {
    const own = layout[zone].indexOf(id);
    return place(layout, id, zone, own !== -1 && own < index ? index - 1 : index);
  }
  const at = layout.slice(0, zone).flat().length + index;
  return placeInColumn(layout, id, layout.flat().indexOf(id) < at ? at - 1 : at);
}

/**
 * Moves a card one place up (-1) or down (1). Past the end of a zone it enters the next one,
 * so these two moves can reach every place. Returns null when there is nowhere to go.
 */
export function step(layout: Layout, id: PanelId, by: -1 | 1, columns: boolean): Layout | null {
  if (!columns) {
    const index = layout.flat().indexOf(id) + by;
    return index < 0 || index >= layout.flat().length ? null : placeInColumn(layout, id, index);
  }
  const zone = zoneOf(layout, id);
  const index = layout[zone].indexOf(id) + by;
  if (index >= 0 && index < layout[zone].length) return place(layout, id, zone, index);
  const next = layout[zone + by];
  return next ? place(layout, id, zone + by, by === 1 ? 0 : next.length) : null;
}
