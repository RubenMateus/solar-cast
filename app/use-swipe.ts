import { useRef, useState } from "react";
import { flushSync } from "react-dom";

/** How far a finger moves, in pixels, before it's clear which way it goes. */
const START = 10;
/** How far it has to get for another day. */
const ENOUGH = 48;

type Swipe = { pointer: number; x: number; y: number; dx: number; sideways: boolean };

export type Slides = {
  /** The day in sight next to the current one, during a swipe. */
  beside: "previous" | "next" | null;
  /** Changes with every swipe to another day, so the day that slid in keeps its elements. */
  flipped: boolean;
};

/**
 * Lets a finger swipe a card to another day: left for the next, right for the previous.
 * Spread `area` on the card and give the rest to <DaySlides>.
 * A mouse is left alone, because it drags the card to another place.
 */
export function useSwipe(onStep: (by: -1 | 1) => void, enabled: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | null>(null);
  const settling = useRef<Animation | null>(null);
  const [slides, setSlides] = useState<Slides>({ beside: null, flipped: false });

  function onPointerDown(event: React.PointerEvent) {
    // A second finger means zooming.
    if (!event.isPrimary) return putBack();
    if (!enabled || event.pointerType === "mouse" || !(event.target instanceof Element)) return;
    // On the curve, a finger picks an hour.
    if (event.target.closest(".recharts-wrapper")) return;
    swipe.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, sideways: false };
  }

  function onPointerMove(event: React.PointerEvent<HTMLElement>) {
    const now = swipe.current;
    if (now?.pointer !== event.pointerId) return;
    now.dx = event.clientX - now.x;
    const dy = event.clientY - now.y;
    if (!now.sideways) {
      if (Math.hypot(now.dx, dy) < START) return;
      if (Math.abs(dy) >= Math.abs(now.dx)) return putBack();
      now.sideways = true;
      settling.current?.cancel();
    }
    follow(now.dx, event.currentTarget.offsetWidth);
  }

  function onPointerUp(event: React.PointerEvent<HTMLElement>) {
    const now = swipe.current;
    if (now?.pointer !== event.pointerId) return;
    if (!now.sideways || Math.abs(now.dx) < ENOUGH) return putBack();
    swipe.current = null;
    const by = now.dx < 0 ? 1 : -1;
    const height = track.current?.offsetHeight ?? 0;
    // The new day takes over at once, and the old one becomes its neighbour while both slide on.
    flushSync(() => {
      setSlides(({ flipped }) => ({ beside: by === 1 ? "previous" : "next", flipped: !flipped }));
      onStep(by);
    });
    settle(now.dx + by * event.currentTarget.offsetWidth, height);
  }

  /** Moves the days along with the finger. The card grows or shrinks on the way to the other day's height. */
  function follow(dx: number, width: number) {
    const beside = dx < 0 ? "next" : "previous";
    setSlides((old) => (old.beside === beside ? old : { ...old, beside }));
    const days = track.current;
    if (!days) return;
    days.style.transform = `translateX(${dx}px)`;
    const [current, other = current] = [...days.children] as HTMLElement[];
    const part = Math.min(Math.abs(dx) / width, 1);
    days.style.height = `${current.offsetHeight + (other.offsetHeight - current.offsetHeight) * part}px`;
  }

  function putBack() {
    const now = swipe.current;
    swipe.current = null;
    if (now?.sideways) settle(now.dx, track.current?.offsetHeight ?? 0);
  }

  /** Slides the current day into place, from where it is now. */
  function settle(x: number, height: number) {
    const days = track.current;
    if (!days) return;
    days.style.transform = days.style.height = "";
    const done = () => setSlides((old) => ({ ...old, beside: null }));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
    settling.current = days.animate(
      [{ transform: `translateX(${x}px)`, height: `${height}px` }, { transform: "translateX(0)", height: `${days.offsetHeight}px` }],
      { duration: 250, easing: "ease-out" },
    );
    settling.current.onfinish = done;
  }

  return {
    track,
    slides,
    area: {
      // The browser keeps scrolling up and down and zooming. The table has its own say because it can scroll sideways.
      className: "touch-pan-y touch-pinch-zoom **:data-[slot=table-container]:touch-pan-y **:data-[slot=table-container]:touch-pinch-zoom",
      onPointerDown, onPointerMove, onPointerUp, onPointerCancel: putBack,
    },
  };
}
