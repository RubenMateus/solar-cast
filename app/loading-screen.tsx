"use client";

import { useEffect } from "react";

/** Lets the browser keep the loading screen, so the next visit starts with it. See lib/loading-screen.ts. */
export function LoadingScreen() {
  useEffect(() => {
    // In development it would only get in the way.
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker?.register("/sw.js").catch((error) => console.error("No loading screen:", error));
  }, []);
  return null;
}
