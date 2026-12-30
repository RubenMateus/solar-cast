"use client";

import {
  closestCorners, DndContext, type DragEndEvent, type DragOverEvent, DragOverlay, PointerSensor, useDroppable, useSensor, useSensors,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { type Layout, type PanelId, place, placeInColumn, step, zoneOf } from "@/lib/layout";
import { cn } from "@/lib/utils";

type Props = {
  layout: Layout;
  names: Record<PanelId, string>;
  onChange: (layout: Layout) => void;
  onReset: () => void;
  onDone: () => void;
};

/** Tailwind's lg, where the page gets two columns. */
const COLUMNS = "(min-width: 64rem)";

function useColumns() {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(COLUMNS);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(COLUMNS).matches,
    () => false,
  );
}

// Dragging is only for pointers; the arrow buttons do the same for everyone else and announce it themselves.
const SILENT = {
  announcements: { onDragStart: () => undefined, onDragOver: () => undefined, onDragEnd: () => undefined, onDragCancel: () => undefined },
  screenReaderInstructions: { draggable: "" },
};

/** The page's cards as short bars, to put them in another order. */
export function ArrangePanels({ layout, names, onChange, onReset, onDone }: Props) {
  const { t: { arrange: t } } = useLanguage();
  const columns = useColumns();
  const [dragged, setDragged] = useState<PanelId | null>(null);
  /** The layout while a card is being dragged into another zone. */
  const [draft, setDraft] = useState<Layout | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const current = draft ?? layout;
  const zones: PanelId[][] = columns ? current : [current.flat()];
  const zoneNames = columns ? [t.left, t.right, t.wide] : [null];

  /** Where the pointer is: over a zone's empty part or over a card. */
  function target(over: DragOverEvent["over"]) {
    if (!over) return null;
    if (typeof over.id === "number") return { zone: over.id, index: zones[over.id].length };
    const id = over.id as PanelId;
    const zone = zones.findIndex((ids) => ids.includes(id));
    return { zone, index: zones[zone].indexOf(id) };
  }

  function dragOver({ active, over }: DragOverEvent) {
    const to = target(over);
    const id = active.id as PanelId;
    if (columns && to && to.zone !== zoneOf(current, id)) setDraft(place(current, id, to.zone, to.index));
  }

  function dragEnd({ active, over }: DragEndEvent) {
    const to = target(over);
    const id = active.id as PanelId;
    if (to) onChange(columns ? place(current, id, to.zone, to.index) : placeInColumn(current, id, to.index));
    stopDragging();
  }

  function stopDragging() {
    setDragged(null);
    setDraft(null);
  }

  function move(id: PanelId, by: -1 | 1) {
    const next = step(layout, id, by, columns);
    if (!next) return;
    onChange(next);
    const zone = columns ? zoneOf(next, id) : 0;
    const ids = columns ? next[zone] : next.flat();
    const position = fill(t.position, { position: ids.indexOf(id) + 1, count: ids.length });
    setAnnouncement([names[id], zoneNames[zone], position].filter(Boolean).join(", "));
  }

  return (
    <section aria-label={t.title} className="grid gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <p className="min-w-0 flex-1 basis-64 text-muted-foreground">{t.hint}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11 px-4" onClick={onReset}>{t.reset}</Button>
          <Button className="h-11 px-5" onClick={onDone} autoFocus>{t.done}</Button>
        </div>
      </div>
      <DndContext
        id="arrange"
        sensors={sensors}
        collisionDetection={closestCorners}
        accessibility={SILENT}
        onDragStart={({ active }) => setDragged(active.id as PanelId)}
        onDragOver={dragOver}
        onDragEnd={dragEnd}
        onDragCancel={stopDragging}
      >
        <div className="grid gap-3.5 lg:grid-cols-2">
          {zones.map((ids, zone) => (
            <Zone key={zone} zone={zone} ids={ids} name={zoneNames[zone]}>
              {ids.map((id) => <Bar key={id} id={id} name={names[id]} canMove={(by) => step(layout, id, by, columns) !== null} onMove={(by) => move(id, by)} />)}
            </Zone>
          ))}
        </div>
        <DragOverlay>
          {dragged && <div className={cn(BAR, "cursor-grabbing shadow-lg")}><BarName name={names[dragged]} /></div>}
        </DragOverlay>
      </DndContext>
      <p role="status" className="sr-only">{announcement}</p>
    </section>
  );
}

function Zone({ zone, ids, name, children }: { zone: number; ids: PanelId[]; name: string | null; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: zone });
  return (
    <div className={cn("grid content-start gap-1.5", zone === 2 && "lg:col-span-2")}>
      {name && <h2 className="text-sm text-muted-foreground">{name}</h2>}
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          aria-label={name ?? undefined}
          className={cn(
            "grid min-h-19 content-start gap-2 lg:h-full lg:rounded-2xl lg:border lg:border-dashed lg:border-input lg:p-2",
            isOver && "lg:bg-accent/60",
          )}
        >
          {children}
        </ul>
      </SortableContext>
    </div>
  );
}

const BAR = "flex min-h-14 items-center gap-1 rounded-xl bg-card pr-1.5 pl-3 text-card-foreground ring-1 ring-foreground/10";

function BarName({ name }: { name: string }) {
  return (
    <>
      <GripVertical className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="mr-auto min-w-0 py-2 pl-1.5 font-medium select-none">{name}</span>
    </>
  );
}

type BarProps = { id: PanelId; name: string; canMove: (by: -1 | 1) => boolean; onMove: (by: -1 | 1) => void };

function Bar({ id, name, canMove, onMove }: BarProps) {
  const { t: { arrange: t } } = useLanguage();
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(BAR, "cursor-grab touch-none", isDragging && "opacity-40")}
    >
      <BarName name={name} />
      {([[-1, t.up, ArrowUp], [1, t.down, ArrowDown]] as const).map(([by, label, Icon]) => (
        // Not `disabled`, which would drop the keyboard focus when a card reaches the end.
        <Button key={by} variant="ghost" className="size-11 aria-disabled:opacity-30" aria-label={fill(label, { name })}
          aria-disabled={!canMove(by)} onClick={(event) => { onMove(by); keepFocus(id, by, event.currentTarget); }} data-move={`${id}${by}`}>
          <Icon aria-hidden />
        </Button>
      ))}
    </li>
  );
}

/** Moving a card rebuilds its button in the new place, so the focus has to follow. */
function keepFocus(id: PanelId, by: -1 | 1, button: Element) {
  const page = button.ownerDocument;
  requestAnimationFrame(() => page.querySelector<HTMLElement>(`[data-move="${id}${by}"]`)?.focus());
}
