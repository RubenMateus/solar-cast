type Options = {
  logo: string;
  themes: Record<string, { light: string; dark: string }>;
  themeCookie: string;
  /** "Loading…" in every language. */
  texts: Record<string, string>;
  languageCookie: string;
};

/**
 * What people see while the server is still working on the page they opened.
 * It needs nothing else from the network, and asks for the real page as soon as
 * it is visible. Browsers keep showing it until that page starts to arrive.
 */
export function loadingScreen({ logo, themes, themeCookie, texts, languageCookie }: Options): string {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Solar Cast</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; background: var(--light); }
  svg { display: block; width: 6rem; animation: breathe 1.6s ease-in-out infinite alternate; }
  p { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @keyframes breathe { from { transform: scale(0.92); opacity: 0.65; } }
  @media (prefers-color-scheme: dark) { body { background: var(--dark); } }
  @media (prefers-reduced-motion: reduce) { svg { animation: none; } }
</style>
<body>
<div aria-hidden="true">${logo}</div>
<p role="status"></p>
<script>
  const cookie = (name) => document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.slice(name.length + 1);
  const themes = ${JSON.stringify(themes)}, texts = ${JSON.stringify(texts)};
  const { light, dark } = themes[cookie("${themeCookie}")] ?? themes.sunny;
  const language = [cookie("${languageCookie}"), navigator.language.slice(0, 2)].find((l) => l in texts) ?? "en";
  document.body.style.cssText = "--light:" + light + ";--dark:" + dark;
  for (const [scheme, content] of Object.entries({ light, dark })) {
    const bar = Object.assign(document.createElement("meta"), { name: "theme-color", media: "(prefers-color-scheme: " + scheme + ")", content });
    document.head.append(bar);
  }
  document.documentElement.lang = language;
  document.querySelector("p").textContent = texts[language];
  // The short wait lets the browser draw this screen first.
  addEventListener("load", () => setTimeout(() => location.reload(), 50));
</script>
`;
}

/** How long the server may take before the loading screen appears, so quick answers don't make it flash. */
const PATIENCE_MS = 200;
/** An answer nobody came back for is dropped, so it can't turn up later as an old page. */
const KEEP_MS = 10_000;

/**
 * The script browsers keep between visits. It answers with the loading screen when
 * the server is slow, and hands over the server's answer when that screen reloads.
 * So the server is asked only once. It stores no pages.
 */
export function serviceWorker(page: string): string {
  return `const PAGE = ${JSON.stringify(page)};
const waiting = new Map();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Only pages being opened. Sign-in only passes through /auth, so it is left alone.
  if (request.mode !== "navigate" || request.method !== "GET" || new URL(request.url).pathname.startsWith("/auth/")) return;

  const asked = waiting.get(request.url);
  if (asked) {
    waiting.delete(request.url);
    event.respondWith(asked);
    return;
  }
  const answer = fetch(request);
  event.waitUntil(answer.catch(() => {}));
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => {
      waiting.set(request.url, answer);
      setTimeout(() => { if (waiting.get(request.url) === answer) waiting.delete(request.url); }, ${KEEP_MS});
      resolve(new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }));
    }, ${PATIENCE_MS});
  });
  // An answer can be used only once, so one that came in time must not be kept for later.
  const quick = answer.finally(() => clearTimeout(timer));
  event.respondWith(Promise.race([quick, slow]));
});
`;
}
