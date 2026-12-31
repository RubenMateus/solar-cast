"use client";

import { createContext, use } from "react";
import type { Person } from "@/lib/supabase/person";

const PersonContext = createContext<Promise<Person | null>>(Promise.resolve(null));

/** Set once around every page, so the loading and error pages know who is signed in too. */
export const PersonProvider = PersonContext.Provider;
/** Waits for the answer, so use it inside a Suspense boundary. */
export const usePerson = () => use(use(PersonContext));

const hideBroken = (image: HTMLImageElement | null) => {
  if (image?.complete && !image.naturalWidth) image.hidden = true;
};

/** The user's Google picture. Their initial sits behind it, for when there is none or it doesn't load. */
export function PersonPicture({ person: { initial, picture } }: { person: Person }) {
  return (
    <span aria-hidden className="relative -mt-1.5 -mb-0.5 grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground sm:my-0 sm:size-8 sm:text-sm">
      {initial}
      {/* Google refuses some pictures when the request says which site it comes from. */}
      {picture && <img src={picture} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover"
        // The ref catches a picture that failed before the page's scripts loaded.
        ref={hideBroken} onError={({ currentTarget }) => hideBroken(currentTarget)} />}
    </span>
  );
}
