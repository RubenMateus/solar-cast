function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env.local and fill it in.`);
  return value;
}

// Only the publishable key belongs here: the database's access rules decide what
// each user can see, and a secret key would bypass them.
export const SUPABASE_URL = required("SUPABASE_URL", process.env.SUPABASE_URL);
export const SUPABASE_KEY = required("SUPABASE_PUBLISHABLE_KEY", process.env.SUPABASE_PUBLISHABLE_KEY);
