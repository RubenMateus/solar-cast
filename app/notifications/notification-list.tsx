"use client";

import { Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { markRead } from "./actions";

export type Item = { day: string; title: string; detail: string; savedAt: string; received: string; unread: boolean };

export function NotificationList({ items }: { items: Item[] }) {
  const { t } = useLanguage();
  // Marking them read refreshes the page, but they should still look new during this visit.
  const [fresh] = useState(() => new Set(items.filter((item) => item.unread).map((item) => item.day)));
  const newestUnread = items.find((item) => item.unread)?.savedAt;

  // Done here rather than while loading the page, because links load pages ahead of a visit.
  useEffect(() => {
    if (newestUnread) void markRead(newestUnread);
  }, [newestUnread]);

  return (
    <Card>
      <CardContent>
        <ul className="divide-y">
          {items.map((item) => {
            const isNew = item.unread || fresh.has(item.day);
            return (
              <li key={item.day} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
                  isNew && "bg-linear-135 from-glow-from to-glow-to text-sun")}>
                  <Sun className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className={cn("text-base", isNew ? "font-semibold" : "font-medium")}>{item.title}</h3>
                  <p>{item.detail}</p>
                  <div className="mt-1 flex items-center justify-between gap-3 text-[0.8125rem] text-muted-foreground">
                    <time dateTime={item.savedAt}>{item.received}</time>
                    {isNew && (
                      <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                        {t.notifications.new}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
