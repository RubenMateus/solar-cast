import { createClient } from "@supabase/supabase-js";
import { saveDueForecasts } from "@/lib/evening";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export const maxDuration = 60;

/** Called by the database's evening schedule, which sends its own token. */
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ error: "Token needed" }, { status: 401 });
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  try {
    const result = await saveDueForecasts(supabase, token);
    return Response.json(result, { status: result.failed > 0 ? 502 : 200 });
  } catch (error) {
    // 42501 is the database refusing the token.
    if ((error as { code?: string }).code === "42501") return Response.json({ error: "Wrong token" }, { status: 401 });
    console.error("Could not load the homes due a forecast:", error);
    return Response.json({ error: "Database problem" }, { status: 500 });
  }
}
