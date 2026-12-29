"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function ForecastError({ reset }: { reset: () => void }) {
  const router = useRouter();
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <main>
      <h1>Solar Cast</h1>
      <p>The weather service didn’t send a forecast. Try again in a minute.</p>
      <button className="retry" onClick={retry}>Try again</button>
    </main>
  );
}
