import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "./app-shell";

export default function Loading() {
  return (
    <AppShell>
      <p role="status" className="sr-only">Loading the forecast…</p>
      <div aria-hidden className="grid items-start gap-3.5 lg:grid-cols-2">
        <div className="grid gap-3.5">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </AppShell>
  );
}
