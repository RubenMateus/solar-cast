import { useRef } from "react";

/** How far a finger moves, in pixels, before it's clear which way it goes. */
const START = 10;
/** How far it has to get for another day. */
const ENOUGH = 48;

type Swipe = { pointer: number; x: number; y: number; sideways: boolean };

/**
 * Lets a finger swipe a card to another day: left for the next, right for the previous.
 * Spread `area` on the card and put `moving` on the part that follows the finger.
 * A mouse is left alone, because it drags the card to another place.
 */
export function useSwipe(onStep: (by: -1 | 1) => void) {
  const moving = useRef<HTMLDivElement>(null);
  const swipe = useRef<Swipe | null>(null);

  function onPointerDown(event: React.PointerEvent) {
    // A second finger means zooming.
    if (!event.isPrimary) return end();
    if (event.pointerType === "mouse" || !(event.target instanceof Element)) return;
    // On the curve, a finger picks an hour.
    if (event.target.closest(".recharts-wrapper")) return;
    swipe.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, sideways: false };
  }

  function onPointerMove(event: React.PointerEvent) {
    const now = swipe.current;
    if (now?.pointer !== event.pointerId) return;
    const dx = event.clientX - now.x;
    const dy = event.clientY - now.y;
    if (!now.sideways) {
      if (Math.hypot(dx, dy) < START) return;
      if (Math.abs(dy) >= Math.abs(dx)) return end();
      now.sideways = true;
    }
    if (moving.current) moving.current.style.transform = `translateX(${dx}px)`;
  }

  function onPointerUp(event: React.PointerEvent) {
    const now = swipe.current;
    if (now?.pointer !== event.pointerId) return;
    const dx = event.clientX - now.x;
    if (!now.sideways || Math.abs(dx) < ENOUGH) return end();
    onStep(dx < 0 ? 1 : -1);
    // The new day comes in from the side the finger came from.
    end(dx < 0 ? "40%" : "-40%");
  }

  /** Lets go of the card. What's on it slides into place, from where the finger left it or from the side given. */
  function end(from?: string) {
    const part = moving.current;
    const start = from ? `translateX(${from})` : part?.style.transform;
    swipe.current = null;
    if (!part || !start) return;
    part.style.transform = "";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    part.animate([{ transform: start, opacity: from ? 0 : 1 }, { transform: "none", opacity: 1 }], { duration: 200, easing: "ease-out" });
  }

  return {
    moving,
    area: {
      // The browser keeps scrolling up and down and zooming. The table has its own say because it can scroll sideways.
      className: "touch-pan-y touch-pinch-zoom **:data-[slot=table-container]:touch-pan-y **:data-[slot=table-container]:touch-pinch-zoom",
      onPointerDown, onPointerMove, onPointerUp, onPointerCancel: () => end(),
    },
  };
}
