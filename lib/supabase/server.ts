import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export async function createClient() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        try {
          changes.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Pages can't write cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** The signed-in user's id, checked against the token's signature, or null. */
export async function getUserId(supabase: Awaited<ReturnType<typeof createClient>>): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}
