import { createClient } from "./server";

/** What the header shows of the signed-in user. */
export type Person = { initial: string; email?: string; picture?: string };

/** The signed-in user as Google described them at sign-in, or null. */
export async function getPerson(): Promise<Person | null> {
  const { data } = await (await createClient()).auth.getClaims();
  if (!data) return null;
  const { email, user_metadata: google } = data.claims;
  return {
    initial: [...(google?.full_name || email || "?")][0].toUpperCase(),
    email,
    picture: google?.avatar_url,
  };
}
