"use client";

import {
  type CollisionDetection, DndContext, type DragEndEvent, DragOverlay, MeasuringStrategy, PointerSensor, useDraggable, useDroppable,
  useSensor, useSensors,
} from "@dnd-kit/core";
import { GripHorizontal } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/translator";
import { drop, type Layout, type PanelId, step, zoneOf } from "@/lib/layout";
import { cn } from "@/lib/utils";

type Props = {
  layout: Layout;
  names: Record<PanelId, string>;
  cards: Record<PanelId, React.ReactNode>;
  onChange: (layout: Layout) => void;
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

/** A mouse can grab a card anywhere except on its controls. Fingers need the handle, because they also scroll the page. */
class CardSensor extends PointerSensor {
  static activators = [{
    eventName: "onPointerDown" as const,
    handler: ({ nativeEvent: event }: React.PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return false;
      if (event.target.closest("[data-handle]")) return true;
      return event.pointerType === "mouse" && !event.target.closest("a, button, input, label, .recharts-wrapper");
    },
  }];
}

/** The gap nearest to the pointer. */
const nearestGap: CollisionDetection = ({ pointerCoordinates: pointer, droppableContainers, droppableRects }) => {
  if (!pointer) return [];
  return droppableContainers.flatMap((container) => {
    const rect = droppableRects.get(container.id);
    if (!rect) return [];
    const dx = Math.max(rect.left - pointer.x, 0, pointer.x - rect.right);
    const dy = Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom);
    return [{ id: container.id, data: { droppableContainer: container, value: Math.hypot(dx, dy) } }];
  }).sort((a, b) => a.data.value - b.data.value);
};

// The handles explain and announce themselves, in the page's language.
const SILENT = {
  announcements: { onDragStart: () => undefined, onDragOver: () => undefined, onDragEnd: () => undefined, onDragCancel: () => undefined },
  screenReaderInstructions: { draggable: "" },
};

type Gap = { zone: number; index: number };
type Lifted = { id: PanelId; card: HTMLElement; scale: number; origin: string };

/** The page's cards, which people can drag into the order they like. */
export function MovableCards({ layout, names, cards, onChange }: Props) {
  const { t: { arrange: t } } = useLanguage();
  const columns = useColumns();
  const page = useRef<HTMLDivElement>(null);
  const [lifted, setLifted] = useState<Lifted | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(useSensor(CardSensor, { activationConstraint: { distance: 6 } }));
  const zoneNames = [t.left, t.right, t.wide];
  const [left, right] = layout;
  const oneColumnEmpty = (left.length === 0) !== (right.length === 0);

  const find = (selector: string) => page.current?.querySelector<HTMLElement>(selector);

  function lift(id: PanelId, event: Event) {
    const card = find(`[data-card="${id}"]`);
    if (!card || !(event instanceof PointerEvent)) return;
    const { left: x, top: y, height } = card.getBoundingClientRect();
    // Tall cards shrink towards the pointer, so the rest of the page stays in sight.
    setLifted({ id, card, scale: Math.min(1, 280 / height), origin: `${event.clientX - x}px ${event.clientY - y}px` });
  }

  function dragEnd({ over }: DragEndEvent) {
    const gap = over?.data.current as Gap | undefined;
    if (lifted && gap) onChange(drop(layout, lifted.id, gap.zone, gap.index, columns));
    setLifted(null);
  }

  function move(id: PanelId, by: -1 | 1) {
    const next = step(layout, id, by, columns);
    if (!next) return;
    onChange(next);
    const zone = zoneOf(next, id);
    const ids = columns ? next[zone] : next.flat();
    const position = fill(t.position, { position: ids.indexOf(id) + 1, count: ids.length });
    setAnnouncement([names[id], columns && zoneNames[zone], position].filter(Boolean).join(", "));
    // Moving a card rebuilds its handle in the new place, so the focus has to follow.
    requestAnimationFrame(() => find(`[data-handle="${id}"]`)?.focus());
  }

  return (
    <DndContext
      id="cards"
      sensors={sensors}
      collisionDetection={nearestGap}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={SILENT}
      onDragStart={({ active, activatorEvent }) => lift(active.id as PanelId, activatorEvent)}
      onDragEnd={dragEnd}
      onDragCancel={() => setLifted(null)}
    >
      <div ref={page} className={cn("relative grid items-start gap-3.5", !oneColumnEmpty && "lg:grid-cols-2")}>
        {layout.map((ids, zone) => {
          if (ids.length === 0) {
            return lifted && columns && (
              <EmptyZone key={zone} zone={zone} name={zoneNames[zone]}
                className={zone === 2 ? "col-span-full" : oneColumnEmpty && cn("absolute inset-y-0 z-1000 w-1/4", zone === 0 ? "left-0" : "right-0")} />
            );
          }
          const own = lifted ? ids.indexOf(lifted.id) : -1;
          return (
            <div key={zone} className={cn("grid min-w-0 gap-3.5", zone === 2 && "lg:col-span-full")}>
              {ids.map((id, index) => (
                <MovableCard key={id} id={id} name={names[id]} zone={zone} index={index} last={index === ids.length - 1}
                  // Dropping a card right before or after itself changes nothing.
                  quiet={own === -1 ? [] : [own, own + 1]} onMove={(by) => move(id, by)}>
                  {cards[id]}
                </MovableCard>
              ))}
            </div>
          );
        })}
      </div>
      <p id="move-hint" hidden>{t.keys}</p>
      <p role="status" className="sr-only">{announcement}</p>
      <DragOverlay dropAnimation={null}>{lifted && <Copy {...lifted} />}</DragOverlay>
    </DndContext>
  );
}

type CardProps = {
  id: PanelId;
  name: string;
  zone: number;
  index: number;
  last: boolean;
  quiet: number[];
  onMove: (by: -1 | 1) => void;
  children: React.ReactNode;
};

function MovableCard({ id, name, zone, index, last, quiet, onMove, children }: CardProps) {
  const { t: { arrange: t } } = useLanguage();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id });

  function keyDown(event: React.KeyboardEvent) {
    const by = { ArrowUp: -1, ArrowDown: 1 }[event.key] as -1 | 1 | undefined;
    if (!by) return;
    event.preventDefault();
    onMove(by);
  }

  return (
    <div className="relative min-w-0">
      <DropLine zone={zone} index={index} quiet={quiet.includes(index)} className="-top-[0.4375rem]" />
      <div ref={setNodeRef} {...listeners} data-card={id} className={cn("relative cursor-grab transition-opacity", isDragging && "opacity-35")}>
        {children}
        <button type="button" data-handle={id} aria-label={fill(t.move, { name })} aria-describedby="move-hint" onKeyDown={keyDown}
          className="absolute inset-x-0 top-0 mx-auto flex h-6 w-20 cursor-grab touch-none justify-center rounded-lg pt-0.5 text-muted-foreground/70 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
          <GripHorizontal className="size-4" aria-hidden />
        </button>
      </div>
      {last && <DropLine zone={zone} index={index + 1} quiet={quiet.includes(index + 1)} className="-bottom-[0.4375rem]" />}
    </div>
  );
}

/** Marks the gap where the card will land. Drawn above the card being dragged. */
function DropLine({ zone, index, quiet, className }: Gap & { quiet: boolean; className: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${zone}:${index}`, data: { zone, index } });
  return (
    <div ref={setNodeRef} data-drop={isOver && !quiet ? "" : undefined} className={cn("pointer-events-none absolute inset-x-0 z-1000 h-0", className)}>
      {isOver && !quiet && <div className="h-1 -translate-y-1/2 rounded-full bg-ring" />}
    </div>
  );
}

function EmptyZone({ zone, name, className }: { zone: number; name: string; className?: string | false }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${zone}:0`, data: { zone, index: 0 } });
  return (
    <div ref={setNodeRef} className={cn(
      "flex min-h-20 items-center justify-center rounded-xl border-2 border-dashed border-input bg-background/85 p-2 text-center text-sm text-muted-foreground",
      isOver && "border-ring bg-accent text-accent-foreground", className)}>
      {name}
    </div>
  );
}

/** A picture of the card, so dragging it doesn't start a second one with its own state. */
function Copy({ card, scale, origin }: Lifted) {
  return (
    <div
      inert
      aria-hidden
      ref={(node) => {
        const copy = card.cloneNode(true) as HTMLElement;
        // Without the original's dimming.
        copy.className = "relative";
        node?.replaceChildren(copy);
      }}
      style={{ transform: `scale(${scale})`, transformOrigin: origin }}
      className="cursor-grabbing rounded-xl opacity-95 shadow-xl"
    />
  );
}
