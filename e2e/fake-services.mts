/**
 * Stands in for Supabase, Google sign-in and Open-Meteo during the browser tests.
 * Everything is kept in memory, and every sign-in makes a new user, so tests
 * can run side by side. It doesn't check access rules: supabase/tests does that.
 */
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";

const PORT = 3101;
const DAY_MS = 86_400_000;
/** What the evening job "saved" for today and yesterday, for every user. */
const FORECAST_KWH = 10;

type Row = Record<string, unknown>;
type User = { home: Row | null; weather: Row | null; production: Map<string, number> };
const users = new Map<string, User>();

const lisbonDay = (offset = 0) =>
  new Date(Date.now() + offset * DAY_MS).toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });

/** Eight days: a sunny one, a rainy one, then cloudy ones. */
function weather() {
  const hourly = {
    time: [] as string[],
    global_tilted_irradiance: [] as number[],
    temperature_2m: [] as number[],
    wind_speed_10m: [] as number[],
    weather_code: [] as number[],
  };
  for (let day = 0; day < 8; day++) {
    const [peak, code] = [[900, 0], [150, 61]][day] ?? [500, 3];
    for (let hour = 0; hour < 24; hour++) {
      hourly.time.push(`${lisbonDay(day)}T${String(hour).padStart(2, "0")}:00`);
      hourly.global_tilted_irradiance.push(Math.max(0, Math.round(peak * Math.sin(((hour - 7) / 12) * Math.PI))));
      hourly.temperature_2m.push(18);
      hourly.wind_speed_10m.push(2);
      hourly.weather_code.push(code);
    }
  }
  return { timezone: "Europe/Lisbon", hourly };
}

const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const authUser = (id: string) => ({ id, aud: "authenticated", role: "authenticated", email: "test@example.com" });

function session() {
  const id = randomUUID();
  users.set(id, { home: null, weather: null, production: new Map() });
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  // With HS256 the Supabase client asks the server who the user is, so the signature isn't checked.
  const access_token = `${base64({ alg: "HS256", typ: "JWT" })}.${base64({ sub: id, exp: expires_at })}.${base64({})}`;
  return { access_token, token_type: "bearer", expires_in: 3600, expires_at, refresh_token: randomUUID(), user: authUser(id) };
}

function signedIn(request: IncomingMessage): [string, User] {
  const claims = request.headers.authorization?.split(".")[1] ?? "";
  const { sub } = JSON.parse(Buffer.from(claims, "base64url").toString());
  const user = users.get(sub);
  if (!user) throw new Error("Unknown user");
  return [sub, user];
}

async function answer(request: IncomingMessage, url: URL): Promise<unknown> {
  let text = "";
  for await (const chunk of request) text += chunk;
  const body = text ? JSON.parse(text) : null;
  const inRange = (day: string) => url.searchParams.getAll("day").every((filter) => {
    const [operator, value] = filter.split(".");
    return operator === "gte" ? day >= value : operator === "lte" ? day <= value : day === value;
  });

  if (url.pathname.startsWith("/weather/")) return weather();
  switch (`${request.method} ${url.pathname}`) {
    case "GET /health": return {};
    case "POST /auth/v1/token": return session();
    case "GET /auth/v1/user": return authUser(signedIn(request)[0]);
    case "POST /auth/v1/logout": return null;
    case "GET /rest/v1/homes": {
      const { home } = signedIn(request)[1];
      return home ? [home] : [];
    }
    case "POST /rest/v1/rpc/save_settings":
      signedIn(request)[1].home = { ...body.home, panel_sections: body.sections };
      return null;
    case "GET /rest/v1/last_weather": {
      const { weather } = signedIn(request)[1];
      return weather ? [weather] : [];
    }
    case "POST /rest/v1/last_weather":
      signedIn(request)[1].weather = body;
      return null;
    case "GET /rest/v1/daily_forecasts":
      return [lisbonDay(-1), lisbonDay()].filter(inRange).map((day) => ({ day, kwh: FORECAST_KWH }));
    case "GET /rest/v1/daily_production":
      return [...signedIn(request)[1].production].filter(([day]) => inRange(day)).map(([day, kwh]) => ({ day, kwh }));
    case "POST /rest/v1/daily_production":
      signedIn(request)[1].production.set(body.day, body.kwh);
      return null;
    case "DELETE /rest/v1/daily_production": {
      const { production } = signedIn(request)[1];
      [...production.keys()].filter(inRange).forEach((day) => production.delete(day));
      return null;
    }
    default: throw new Error("The fake services don't know this request");
  }
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${PORT}`);
  // Google's page: agrees at once and sends the user back to the app.
  if (url.pathname === "/auth/v1/authorize") {
    const back = new URL(url.searchParams.get("redirect_to") ?? "");
    back.searchParams.set("code", randomUUID());
    response.writeHead(302, { location: back.href }).end();
    return;
  }
  try {
    const result = await answer(request, url);
    if (result === null) response.writeHead(204).end();
    else response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(result));
  } catch (error) {
    console.error(`${request.method} ${request.url}:`, error);
    response.writeHead(500, { "content-type": "application/json" }).end(JSON.stringify({ message: String(error) }));
  }
}).listen(PORT);
